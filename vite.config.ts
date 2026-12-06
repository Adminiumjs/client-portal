import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

import { surfaceJsonPlugin } from "./surface-emit.ts";
import { demoJsonPlugin } from "./demo-emit.ts";
import { DEMO_APP_KEY, DEMO_CLOCK, DEMO_DIR, DEMO_FRAMES, DEMO_PERSONAS, DEMO_SCREENS } from "./src/demo-card.ts";
import { DEMO_MESSAGES } from "./src/demo/strings.ts";
import { APP_KEY, APP_LABEL_KEY, SURFACE_NAV } from "./src/surface-nav.ts";
import { MESSAGES } from "./src/i18n/messages/index.ts";

// https://vite.dev/config/
// `base` defaults to "/" (root deploy on Vercel / DigitalOcean). The
// `build:demo` script overrides it with --base=/demo/client-portal/ so the app can
// be served from the Adminium demo sub-path.
/*
 * Every build-time flag is defined here, ALWAYS, even when unset.
 *
 * This is not belt-and-braces — it is the difference between the flag folding
 * and not. Vite replaces `import.meta.env` with an object literal holding only
 * the vars it actually loaded, so an UNSET var compiles to a runtime property
 * lookup on that object (`const x = {}; x.VITE_ADMINIUM_SURFACE_SIDE`) which no
 * minifier will fold. The branch then survives, and code meant for one build
 * ships in another. Measured: the demo bundle carried the whole same-origin
 * session transport for exactly this reason, and defining the var to `""`
 * dropped it.
 *
 * `define` always emits a literal, so absence becomes `""` rather than a lookup
 * and `SURFACE_SIDE`/`HOSTED`/`DEMO` in `src/surface.ts` fold in every build.
 */
const FLAGS = [
  "VITE_ADMINIUM_SURFACE_SIDE",
  "VITE_ADMINIUM_API_BASE_URL",
  "VITE_ADMINIUM_PUBLISHABLE_KEY",
] as const;

const define = Object.fromEntries(
  FLAGS.map((name) => [
    `import.meta.env.${name}`,
    JSON.stringify(process.env[name] ?? ""),
  ]),
);

/*
 * THE HOSTED DEV LOOP.
 *
 * A hosted surface is served BY Adminium precisely so it shares an origin with
 * the session cookie — which is what a separate Vite dev server breaks, and why
 * hosted mode looked like it had no HMR. It does: this proxies the API back to
 * a local Adminium, so `vite dev` serves the screens with hot reload while the
 * session and the data still come from the real server.
 *
 * `changeOrigin: false` IS the mechanism, and the common default would break
 * it. CSRF leg A derives the expected origin from the request's own `Host`
 * (`apps/server/src/security/csrf.ts`); `changeOrigin: true` rewrites Host to
 * the target, leaving `Origin: localhost:5217` against `Host: localhost:4715`
 * and 403ing every write. Leaving Host alone keeps them equal.
 *
 * MEASURED, not assumed — reads, writes and HMR all verified against a live
 * instance. With the token a write returns its normal validation response; the
 * same write without one still returns `403 CSRF_FAILED`, so the proxy relaxes
 * nothing. The cookie crosses the port because cookies are host-scoped and
 * ignore ports, which is also why you sign in ONCE on Adminium's own origin and
 * the dev server is already authenticated.
 */
const ADMINIUM_DEV_API = process.env.ADMINIUM_DEV_API ?? "http://127.0.0.1:4600";

const server = {
  proxy: { "/api": { target: ADMINIUM_DEV_API, changeOrigin: false } },
};

/*
 * THE CLIENTS' BUNDLE CARRIES NO PDF VIEWER.
 *
 * Only the studio's review draws a PDF (pdf.js, loaded when one is shown). The
 * desk's screens are in the customer build's module graph until the side's
 * literal folds them away, but Vite emits a `?url` asset the moment the module
 * is loaded — so the customer build shipped pdf.js's 1.3 MB worker that nothing
 * there ever asks for. For that build the worker's address is an empty string.
 */
const EMPTY_PDF_WORKER = "\0clients:no-pdf-worker";
function noPdfWorkerForClients(side: string | undefined): Plugin {
  return {
    name: "clients:no-pdf-worker",
    enforce: "pre",
    resolveId(id) {
      return side === "customer" && id.startsWith("pdfjs-dist/build/pdf.worker") ? EMPTY_PDF_WORKER : null;
    },
    load(id) {
      return id === EMPTY_PDF_WORKER ? 'export default "";' : null;
    },
  };
}

export default defineConfig({
  define,
  server,
  plugins: [
    noPdfWorkerForClients(process.env["VITE_ADMINIUM_SURFACE_SIDE"]),
    react(),
    /*
     * `surface.json` beside `index.html`, on surface builds only.
     * Adminium reads it to offer this app's sections
     * in its own sidebar; a build without `VITE_ADMINIUM_SURFACE_SIDE` writes
     * nothing, so the demo and standalone artifacts stay byte-identical.
     *
     * The nav is imported from `src/surface-nav.ts` — the SAME module the app
     * routes with — so the emitted file cannot describe a screen the bundle
     * does not have. Vite bundles this config with its relative imports
     * inlined, which is what makes reading app source from here work at all.
     */
    surfaceJsonPlugin({
      appKey: APP_KEY,
      appLabelKey: APP_LABEL_KEY,
      nav: SURFACE_NAV,
      messages: MESSAGES,
    }),
    /*
     * `demo.json` beside `index.html`, on the demo build only (base
     * `/demo/client-portal/app/`): the website's card reads it for this app's
     * personas, screens, shortcuts and clock row. Its labels are the demo's
     * own words (`src/demo/strings.ts`), in all eight languages; every other
     * build writes nothing.
     */
    demoJsonPlugin({
      appKey: DEMO_APP_KEY,
      dir: DEMO_DIR,
      frames: DEMO_FRAMES,
      screens: DEMO_SCREENS,
      personas: DEMO_PERSONAS,
      clock: DEMO_CLOCK,
      messages: DEMO_MESSAGES,
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        /*
         * Three vendor chunks. React barely changes between releases and the
         * icon set is the biggest dependency, so splitting them keeps the app
         * chunk under Rollup's 500 kB warning and lets a browser reuse both
         * across deploys. Adminium's kits (the skin kit, the legal kit) are
         * Adminium's code and words, not the app's: their own chunk.
         */
        manualChunks: {
          react: ["react", "react-dom", "react-dom/client"],
          icons: ["lucide-react"],
          kits: ["@adminiumjs/skin-kit", "@adminiumjs/skin-kit/react", "@adminiumjs/skin-kit/boot", "@adminiumjs/legal-kit"],
        },
      },
    },
  },
});
