/**
 * What this app's own builds may carry — the checks beyond the fleet's shared
 * surface gate (`surfaceBuild.test.ts`, synced byte for byte from the canonical
 * copy, so nothing app-specific may live there):
 *
 *   - the demo's sample, its card's words and its printed copies are in the
 *     demo build alone (`src/demo/denyList.ts` names them, from the files that
 *     hold them), and the wording on the deny-list is in no build at all;
 *   - a client's page carries the clients' strings and the chrome (the
 *     `customer` and `shared` parts of `translations/`), and no `staff` key:
 *     read from the folder itself, and the clients' modules from the customer
 *     build's own source maps;
 *   - the demo card's own fields (its label keys, its shortcuts) are in the
 *     demo build alone;
 *   - the release sweep over every file each build emits, and the manifest
 *     Adminium installs (`sweep.ts`): no banned word a person could read, in
 *     any language; no private citation; no path from the machine that built
 *     it.
 *
 * Like the shared gate, this BUILDS rather than reading source: only the
 * built bytes say what a visitor downloads.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { NO_WITHDRAWAL } from "@adminiumjs/legal-kit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { COPY_DENY_LIST, demoOnlyMarkers } from "../demo/denyList.ts";
import { DEMO_MESSAGES } from "../demo/strings.ts";
import { DEMO_DIR, DEMO_PERSONAS, DEMO_SCREENS } from "../demo-card.ts";
import { CUSTOMER, SHARED, STAFF } from "../i18n/messages/index.ts";
import { emitted, stringsOf, sweep } from "./sweep.ts";

const REPO = resolve(__dirname, "..", "..");

function build(outDir: string, side: string, extra: string[] = []): string {
  execFileSync("npx", ["vite", "build", "--outDir", outDir, "--emptyOutDir", "--logLevel", "error", ...extra], {
    cwd: REPO,
    // Every flag explicit: a stray VITE_ADMINIUM_* in the shell must not decide what is measured. And a
    // production build, as `npm run build` makes: under vitest NODE_ENV is "test", and Vite then builds
    // React's development runtime, which writes every component's file path into the bundle.
    env: { ...process.env, NODE_ENV: "production", VITE_ADMINIUM_SURFACE_SIDE: side, VITE_ADMINIUM_API_BASE_URL: "", VITE_ADMINIUM_PUBLISHABLE_KEY: "" },
    stdio: "pipe",
  });
  const assets = join(outDir, "assets");
  if (!existsSync(assets)) throw new Error(`no assets/ in ${outDir} — the build did not produce a bundle`);
  const js = readdirSync(assets).filter((f) => f.endsWith(".js"));
  if (js.length === 0) throw new Error(`no .js in ${assets}`);
  return js.map((f) => readFileSync(join(assets, f), "utf8")).join("\n");
}

/** Every source module a build's source maps name, relative to the repo. */
function sourcesOf(dir: string): string[] {
  const assets = join(dir, "assets");
  const out = new Set<string>();
  for (const map of readdirSync(assets).filter((f) => f.endsWith(".js.map"))) {
    const { sources } = JSON.parse(readFileSync(join(assets, map), "utf8")) as { sources: string[] };
    for (const source of sources) out.add(resolve(assets, source).replace(REPO + "/", ""));
  }
  if (out.size === 0) throw new Error(`no source maps in ${assets} — the customer build was not mapped`);
  return [...out];
}

/** Which markers a bundle carries — a small value, so a failure prints the finding, not the bundle. */
const present = (bundle: string, markers: readonly string[]) => markers.filter((m) => bundle.includes(m));

let demo = "";
let staff = "";
let customer = "";
let outs: string[] = [];

beforeAll(() => {
  outs = ["demo", "staff", "customer"].map(() => mkdtempSync(join(tmpdir(), "bundles-gate-")));
  // At the demo's own address, so the build writes the card's `demo.json` too.
  demo = build(outs[0]!, "", [`--base=/demo/${DEMO_DIR}/app/`]);
  staff = build(outs[1]!, "staff");
  customer = build(outs[2]!, "customer", ["--sourcemap"]);
}, 180_000);

afterAll(() => {
  for (const d of outs) rmSync(d, { recursive: true, force: true });
});

describe("the demo's sample and words stay in the demo build", () => {
  it("the demo build carries them", () => {
    // The control: a marker list that matched nothing would pass the next test by silence.
    expect(present(demo, demoOnlyMarkers())).not.toEqual([]);
  });

  it("no surface build carries any of them", () => {
    expect({ staff: present(staff, demoOnlyMarkers()), customer: present(customer, demoOnlyMarkers()) }).toEqual({ staff: [], customer: [] });
  });

  it("no build carries the wording on the deny-list", () => {
    expect({
      demo: present(demo, [...COPY_DENY_LIST]),
      staff: present(staff, [...COPY_DENY_LIST]),
      customer: present(customer, [...COPY_DENY_LIST]),
    }).toEqual({ demo: [], staff: [], customer: [] });
  });
});

describe("a customer bundle carries only the clients' strings", () => {
  const keysOf = (parts: readonly (typeof SHARED)[]) => parts.flatMap((part) => Object.keys(part["en-US"]));
  const quoted = (keys: string[]) => keys.map((key) => `"${key}"`);
  const customerKeys = keysOf([SHARED, CUSTOMER]);
  const deskKeys = keysOf([STAFF]);

  it("the customer build carries every key of its parts, and the staff build every desk key", () => {
    // The controls: keys the bundles spelled differently would make the next test pass by silence.
    expect(customerKeys.length).toBeGreaterThan(100);
    expect(quoted(customerKeys).filter((key) => !customer.includes(key))).toEqual([]);
    expect(present(staff, quoted(deskKeys)).length).toBe(deskKeys.length);
  });

  it("the customer build carries no key of the desk's part", () => {
    expect(present(customer, quoted(deskKeys))).toEqual([]);
  });

  it("no module in the customer build names a key outside the clients' parts", () => {
    const own = new Set(customerKeys);
    const named: string[] = [];
    for (const file of sourcesOf(outs[2]!)) {
      if (!file.startsWith("src/") || file.startsWith("src/i18n/")) continue;
      const src = readFileSync(join(REPO, file), "utf8");
      for (const key of deskKeys) if (src.includes(`"${key}"`) || src.includes(`\`${key}\``)) named.push(`${file}: ${key}`);
      // A key built at run time (`client.terms.${…}`): its prefix must be one of the clients' own.
      for (const m of src.matchAll(/`([a-zA-Z]+(?:\.[a-zA-Z0-9]+)*\.)\$\{/g)) {
        const prefix = m[1]!;
        if (deskKeys.some((key) => key.startsWith(prefix)) || ![...own].some((key) => key.startsWith(prefix))) named.push(`${file}: ${prefix}…`);
      }
    }
    expect(named).toEqual([]);
  });
});

describe("the demo card's own fields stay in the demo build", () => {
  // Its label keys and the ids of its shortcuts: what the card sends and reads, which no real build answers to.
  const fields = () => [
    ...Object.keys(DEMO_MESSAGES["en-US"]).map((key) => `"${key}"`),
    ...DEMO_PERSONAS.map((p) => `"${p.labelKey}"`),
    ...DEMO_SCREENS.flatMap((screen) => (screen.shortcuts ?? []).map((s) => `"${s.id}"`)),
  ];

  it("the demo build carries them, and writes the card's file", () => {
    // The controls: fields the bundle spelled differently would make the next test pass by silence.
    expect(present(demo, fields()).length).toBeGreaterThan(40);
    expect(existsSync(join(outs[0]!, "demo.json"))).toBe(true);
  });

  it("no surface build carries any of them", () => {
    expect({ staff: present(staff, fields()), customer: present(customer, fields()) }).toEqual({ staff: [], customer: [] });
  });
});

describe("the release sweep finds nothing in what ships", () => {
  const MANIFEST = join(REPO, "manifest.json");
  const shipped = () => ({
    demo: emitted(outs[0]!),
    staff: emitted(outs[1]!),
    customer: emitted(outs[2]!),
    manifest: [{ file: "manifest.json", text: readFileSync(MANIFEST, "utf8") }],
  });

  it("reads every kind of file each build emits, and the strings in them", () => {
    // The controls: a sweep over nothing reports nothing.
    const files = shipped();
    const kinds = (list: { file: string }[]) => [...new Set(list.map((f) => f.file.split(".").pop()))].sort();
    expect(kinds(files.demo)).toEqual(expect.arrayContaining(["css", "html", "js", "json", "svg"]));
    expect(kinds(files.staff)).toEqual(expect.arrayContaining(["css", "html", "js", "json"]));
    expect(kinds(files.customer)).toEqual(expect.arrayContaining(["css", "html", "js", "json", "map"]));
    const strings = files.staff.filter((f) => f.file.endsWith(".js")).flatMap((f) => stringsOf(f.text));
    expect(strings.length).toBeGreaterThan(5000);
    expect(strings).toContain("The chase ladder");
  });

  it("would find a planted word, a planted citation and a planted path", () => {
    const planted = (text: string, file = "assets/index-x.js") => [...new Set(sweep([{ file, text }]).map((f) => f.rule))];
    expect(planted('const a = "Upgrade to the full version";')).toEqual(["banned word"]);
    expect(planted('const a = "Pro";')).toEqual(["banned word"]);
    expect(planted('const a = "Wechseln Sie jetzt zur kostenpflichtigen Vollversion.";')).toEqual(["banned word"]);
    expect(planted('const a = "Tarif";')).toEqual(["banned word"]);
    expect(planted('{"label":"Kostenlos"}', "surface.json")).toEqual(["banned word"]);
    expect(planted("<p>Go premium</p>", "index.html")).toEqual(["banned word"]);
    expect(planted('const a = "See §4.3";')).toEqual(["private citation"]);
    expect(planted('const a = "the fix from DP-12";')).toEqual(["private citation"]);
    // A bracketed id is built, not written, so this file carries none itself.
    const tag = (...ids: string[]) => `(${ids.join(" ")})`;
    expect(planted(`const a = "kept on the phone ${tag("F17")}";`)).toEqual(["private citation"]);
    expect(planted(`const a = "a rule ${tag("D6", "Q6")} and a task ${tag("T01-48")}";`)).toEqual(["private citation"]);
    expect(planted('const a = "/Users/someone/app/src/x.ts";')).toEqual(["local path"]);
    expect(planted('{"version":3,"sources":["../src/a.ts"],"sourcesContent":["// see plan 58"]}', "assets/a.js.map")).toEqual(["private citation"]);
    // …but a package's own source text (the legal kit citing the law) is the package's, not the app's.
    expect(planted('{"version":3,"sources":["../node_modules/@adminiumjs/legal-kit/dist/lines.js"],"sourcesContent":["// § 312j BGB"]}', "assets/a.js.map")).toEqual([]);
    // …and so is a line of the kit's own words, whole, which cites the law; the same mark in any other line is caught.
    const kitLine = NO_WITHDRAWAL["de-DE"].madeToDesign;
    expect(kitLine).toContain("§");
    expect(planted(`const a = ${JSON.stringify(kitLine)};`)).toEqual([]);
    expect(planted(`const a = ${JSON.stringify(`${kitLine} `)};`)).toEqual(["private citation"]);
    // …and leaves a name, a key, a document's number and a legitimate word alone.
    expect(planted('const explanation = "freeze"; const k = "nav.plans"; const n = "PRO-1142"; const f = "Liste des tarifs"; const c = "Nabídka pro kterou"; const s = "split(M1)"; const h = "DHT (0xC4)"; const t = "MP3 (ID3)";')).toEqual([]);
  });

  it("no build and no manifest carries a banned word, a private citation or a local path", () => {
    const files = shipped();
    const found = Object.fromEntries(Object.entries(files).map(([build, list]) => [build, sweep(list).map((f) => `${f.rule}: ${f.what} in ${f.file} — ${f.in}`)]));
    expect(found).toEqual({ demo: [], staff: [], customer: [], manifest: [] });
  });
});

describe("the faces' licences ship beside them", () => {
  // Manrope and JetBrains Mono are under the SIL Open Font License, which asks for its text to go with the fonts:
  // each build carries `fonts/OFL-<Family>.txt` for every face it ships, word for word as its authors wrote it.
  const FAMILY: Record<string, string> = { manrope: "OFL-Manrope.txt", "jetbrains-mono": "OFL-JetBrainsMono.txt" };
  it("every build carries the licence of every face it ships, and no face without one", () => {
    for (const out of outs) {
      const fonts = readdirSync(join(out, "fonts"));
      const faces = fonts.filter((f) => f.endsWith(".woff2"));
      expect(faces.length, out).toBeGreaterThan(0);
      const owed = [...new Set(faces.map((f) => Object.keys(FAMILY).find((k) => f.startsWith(`${k}-`)) ?? `no licence named for ${f}`))];
      expect(owed.filter((k) => !(k in FAMILY))).toEqual([]);
      expect(owed.map((k) => FAMILY[k]).filter((t) => !fonts.includes(t!))).toEqual([]);
      for (const text of Object.values(FAMILY)) expect(readFileSync(join(out, "fonts", text), "utf8")).toContain("SIL Open Font License, Version 1.1");
    }
  });
});
