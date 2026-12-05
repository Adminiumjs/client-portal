/**
 * The demo build, served as the website frames it: `dist/` at
 * `/demo/client-portal/app/`, every path under it that names no file
 * answered with `index.html` (the app's own router reads the rest), and
 * nothing else. No proxy, no API: the demo studio lives in the page.
 *
 *   node e2e/visual/serve.mjs [port]     (default 5579)
 */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../../dist");
const BASE = "/demo/client-portal/app/";
const PORT = Number(process.argv[2] ?? process.env.VISUAL_PORT ?? 5579);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
};

function file(path) {
  try {
    return statSync(path).isFile() ? path : null;
  } catch {
    return null;
  }
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (!url.pathname.startsWith(BASE)) {
    res.writeHead(404).end();
    return;
  }
  const rel = normalize(decodeURIComponent(url.pathname.slice(BASE.length))).replace(/^(\.\.[/\\])+/, "");
  const asked = rel === "" || rel === "." ? null : file(join(ROOT, rel));
  // A path with an extension that is not there is a missing file, not a screen.
  if (asked === null && extname(rel) !== "") {
    res.writeHead(404).end();
    return;
  }
  const path = asked ?? join(ROOT, "index.html");
  res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream", "cache-control": "no-store" });
  createReadStream(path).pipe(res);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`demo build on http://127.0.0.1:${PORT}${BASE}`);
});
