/**
 * A STUDIO'S OWN SKIN, ON A BUILT ADMINIUM.
 *
 * One server, the app on two databases (two studios), and two different
 * `local-…-skin` packages uploaded as an owner uploads them (Fernlight, and
 * the same renamed Moss):
 *  - each install's config hands out its own skin, and each file route serves
 *    only its own files at its own pin; Studio says which studio wears which;
 *  - the hostile packages never reach a client: a catalogue key under another
 *    publisher, a script, an SVG, a path out of the package, a file over its
 *    size, a link to `javascript:` or to another host, an input field, a prop
 *    the page never gives, a slot inside a screen's main, a legal slot, a skin
 *    for another major; a second skin attached to a studio that wears one is
 *    kept aside (one per customer surface, Adminium 0.3.83);
 *  - CSS that tries to leave its slot is left out by a real browser's parser.
 *
 * How the skin draws (the frame only, the accept button outside every slot)
 * is held in `src/skin/drawn.test.tsx` and the visual run. It runs where a
 * built Adminium is, after `npm run build:surface` (the clients' build carries
 * the contract and the kit).
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { HOSTILE_CSS, filterInBrowser } from "@adminiumjs/skin-kit/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { DEMO_START, DEMO_ZONE } from "../lib/clock.ts";
import { addOnBundle, appBundle, boot, Caller, ENGINES, missing, ok, PORTS_PER_ENGINE, skinBundle, type Engine, type Server } from "./harness.ts";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const built = existsSync(join(REPO, "dist-surface", "clients", "customer", "skin-contract.json"));
const why = missing() ?? (built ? null : "no built clients' side with its skin contract (npm run build:surface)");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the skins contract must run here, and cannot: ${why}`);
/** After the acceptance contract's engines (or `CONTRACT_SKINS_PORT_BASE`). */
const PORT_BASE = Number(process.env["CONTRACT_SKINS_PORT_BASE"] ?? Number(process.env["CONTRACT_PORT_BASE"] ?? 4870) + 12 * PORTS_PER_ENGINE);
const SUFFIX = process.env["CONTRACT_DB_SUFFIX"] ?? "";
const ADMIN = { email: process.env["E2E_ADMIN_EMAIL"] ?? "e2e@adminium.local", password: process.env["E2E_ADMIN_PASSWORD"] ?? "adminium-e2e-password" };

type Json = Record<string, unknown>;
type Apps = { apps: { key: string; slug?: string; connectionName?: string | null }[] };
type SkinState = { shops: { wears: boolean; slug: string; problems: { path: string; message: string }[] }[] };
const edit = (files: Record<string, Buffer>, path: string, change: (doc: Json) => void) => {
  const doc = JSON.parse((files[path] as Buffer).toString("utf8")) as Json;
  change(doc);
  files[path] = Buffer.from(JSON.stringify(doc));
};
/** Fernlight under another key and name: another studio's own skin. */
const renamed = (key: string, name: string) => (files: Record<string, Buffer>) => {
  edit(files, "manifest.json", (m) => {
    m["key"] = key;
    m["name"] = name;
  });
  edit(files, "skin.json", (s) => {
    s["name"] = name;
  });
};
const assets = (m: Json) => ((m["addOn"] as Json)["skin"] as { assets: string[] }).assets;
type Block = { t: string; c?: Block[] } & Json;
const slotOf = (s: Json, slot: string) => (s["slots"] as Record<string, Block>)[slot]!;

describe.skipIf(why !== null)(`a studio's own skin on a built Adminium${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let server: Server;
      let staff: Caller;
      const db: Record<string, string> = {};
      const slugs: Record<string, string> = {};
      const files: string[] = [];
      let app: { key: string; version: string };

      const upload = async (bundle: { buffer: Buffer; integrity: string }) => staff.post(`/api/v1/add-ons/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer);
      const installSkin = (key: string, connectionId: string) => staff.post("/api/v1/add-ons", { key, version: "1.0.0", attachTo: ["clients"], connectionId });
      const skinState = async (key: string) => ok(await staff.get<SkinState>(`/api/v1/add-ons/${key}/skin`));

      /** The app (and the Invoices add-on it needs) on a database of its own (a file), named `name`; its address's slug. */
      async function studio(name: string): Promise<string> {
        const file = join(tmpdir(), `cp-skins-${engine}-${name}-${String(PORT_BASE)}${SUFFIX}.db`);
        rmSync(file, { force: true });
        writeFileSync(file, "");
        files.push(file);
        db[name] = ok(await staff.post<{ id: string }>("/api/v1/connections", { name, engine: "sqlite", dsn: `sqlite:${file}` }), 201).id;
        ok(await staff.patch(`/api/v1/connections/${db[name]!}`, { timezone: DEMO_ZONE, currency: "USD" }));
        const body = { key: app.key, version: app.version, connectionId: db[name] };
        const plan = ok(await staff.post<{ plan: { checksum: string; installable: boolean } }>("/api/v1/apps/plan", body)).plan;
        if (!plan.installable) throw new Error(`not installable: ${JSON.stringify(plan).slice(0, 2000)}`);
        ok(await staff.post("/api/v1/apps/install", { ...body, planChecksum: plan.checksum }));
        slugs[name] = ok(await staff.get<Apps>("/api/v1/apps")).apps.find((a) => a.key === "clients" && a.connectionName === name)?.slug ?? "";
        return slugs[name]!;
      }
      const at = (name: string) => (slugs[name] === "" ? "/apps/clients/customer/" : `/apps/clients/${slugs[name]!}/customer/`);
      const config = async (path: string) => ok(await new Caller(server.base).get<{ skin?: { key: string; base: string } }>(path));

      beforeAll(async () => {
        server = await boot(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, DEMO_START, { database: `cp_skins_${engine}${SUFFIX}` });
        staff = new Caller(server.base, { origin: server.base });
        await staff.signIn(ADMIN.email, ADMIN.password);
        const addOn = addOnBundle();
        ok(await upload(addOn));
        const bundle = appBundle({ built: true });
        app = bundle;
        const staged = await staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer);
        if (![200, 201].includes(staged.status)) throw new Error(`upload: ${JSON.stringify(staged.body).slice(0, 1500)}`);
        await studio("fern");
        await studio("moss");
        ok(await staff.put("/api/v1/public-api", { enabled: true }));
        ok(await upload(skinBundle("skins/fernlight")));
        ok(await upload(skinBundle("skins/fernlight", renamed("local-moss-skin", "Moss"))));
        ok(await installSkin("local-fernlight-skin", db["fern"]!));
        ok(await installSkin("local-moss-skin", db["moss"]!));
      }, 900_000);

      afterAll(async () => {
        await server?.stop();
        for (const file of files) rmSync(file, { force: true });
      });

      it("hands each studio's clients' pages its own skin, and serves each only its own files", async () => {
        const fern = (await config(`${at("fern")}surface-config.json`)).skin;
        const moss = (await config(`${at("moss")}surface-config.json`)).skin;
        expect(fern?.key).toBe("local-fernlight-skin");
        expect(moss?.key).toBe("local-moss-skin");
        const read = async (url: string) => fetch(`${server.base}${url}`);
        expect(((await (await read(`${fern!.base}skin.json`)).json()) as Json)["name"]).toBe("Fernlight");
        expect(((await (await read(`${moss!.base}skin.json`)).json()) as Json)["name"]).toBe("Moss");
        const font = await read(`${fern!.base}fonts/archivo.woff2`);
        expect([font.status, font.headers.get("content-type"), font.headers.get("x-content-type-options")]).toEqual([200, "font/woff2", "nosniff"]);
        const css = await read(`${fern!.base}css/header.css`);
        expect([css.status, css.headers.get("content-type")?.split(";")[0]]).toEqual([200, "text/css"]);
        // One studio's pin on the other's path, and a file the package doesn't serve: nothing.
        expect((await read(`${at("moss")}_skin/${fern!.base.split("/_skin/")[1]!}skin.json`)).status).toBe(404);
        expect((await read(`${fern!.base}manifest.json`)).status).toBe(404);
        // The clients' build carries the contract Adminium read it from.
        const contract = (await (await read(`${at("fern")}skin-contract.json`)).json()) as Json;
        expect([contract["app"], contract["contract"], contract["container"]]).toEqual(["clients", "1.0", "portal"]);
      });

      it("says in Studio which studio wears which skin", async () => {
        expect((await skinState("local-fernlight-skin")).shops).toEqual([expect.objectContaining({ wears: true, slug: slugs["fern"] })]);
        expect((await skinState("local-moss-skin")).shops).toEqual([expect.objectContaining({ wears: true, slug: slugs["moss"] })]);
      });

      it("never lets a hostile package reach a client", async () => {
        // A catalogue key under Adminium's name, from a file: refused, nothing kept.
        const squat = await upload(
          skinBundle("skins/fernlight", (f) =>
            edit(f, "manifest.json", (m) => {
              m["key"] = "forms";
              m["publisher"] = { id: "adminium", name: "Adminium" };
            }),
          ),
        );
        expect([squat.status, squat.details["reason"]]).toEqual([422, "UPLOAD_NOT_LOCAL"]);
        // A script, an SVG, a path out of the package, a file over its cap: the package is refused, or never worn.
        const refusedPackages: [string, (f: Record<string, Buffer>) => void][] = [
          ["script", (f) => ((f["js/app.js"] = Buffer.from("alert(1)")), edit(f, "manifest.json", (m) => assets(m).push("js/app.js")))],
          ["svg", (f) => ((f["img/logo.svg"] = Buffer.from("<svg onload=alert(1)/>")), edit(f, "manifest.json", (m) => assets(m).push("img/logo.svg")))],
          ["climb", (f) => edit(f, "manifest.json", (m) => assets(m).push("../manifest.json"))],
          ["huge", (f) => (f["css/header.css"] = Buffer.from(`${(f["css/header.css"] as Buffer).toString("utf8")}\n/*${"x".repeat(70 * 1024)}*/\n`))],
        ];
        for (const [name, change] of refusedPackages) {
          const reply = await upload(
            skinBundle("skins/fernlight", (f) => {
              renamed(`local-${name}-skin`, name)(f);
              change(f);
            }),
          );
          if (reply.status === 422) continue;
          await studio(name);
          ok(reply);
          ok(await installSkin(`local-${name}-skin`, db[name]!));
          expect((await config(`${at(name)}surface-config.json`)).skin, name).toBeUndefined();
          expect((await skinState(`local-${name}-skin`)).shops[0]?.problems.length, name).toBeGreaterThan(0);
        }
        // A second skin on a studio that wears one: attached, and the studio keeps wearing the first.
        ok(await upload(skinBundle("skins/fernlight", renamed("local-second-skin", "Second"))));
        expect((await installSkin("local-second-skin", db["fern"]!)).status).toBe(200);
        expect((await config(`${at("fern")}surface-config.json`)).skin?.key).toBe("local-fernlight-skin");
        // A skin for another major: refused at attach, by the contract the clients' pages speak.
        await studio("future");
        ok(
          await upload(
            skinBundle("skins/fernlight", (f) => {
              renamed("local-future-skin", "Future")(f);
              edit(f, "manifest.json", (m) => {
                ((m["addOn"] as Json)["skin"] as Json)["of"] = { app: "clients", contract: "2.0" };
              });
            }),
          ),
        );
        const future = await installSkin("local-future-skin", db["future"]!);
        expect(future.status).toBe(422);
        expect(JSON.stringify(future.body)).toContain("SKIN_CONTRACT");
        // What skin.json may not hold: the package installs, the clients' pages never wear it, and Studio says where.
        const breaks: [string, (s: Json) => void, string][] = [
          ["input", (s) => slotOf(s, "header").c!.push({ t: "input", name: "card" }), 'block type "input"'],
          ["script-link", (s) => slotOf(s, "footer").c!.push({ t: "link", to: "javascript:alert(1)", text: "{brand.name}" }), "javascript:alert(1)"],
          ["far-link", (s) => slotOf(s, "footer").c!.push({ t: "link", to: "//evil.example/x", text: "{brand.name}" }), "//evil.example/x"],
          ["unknown-prop", (s) => slotOf(s, "footer").c!.push({ t: "text", text: "{brand.email}" }), "email"],
          ["rules-slot", (s) => ((s["slots"] as Json)["proposal"] = { t: "stack", c: [] }), "proposal"],
          ["legal-slot", (s) => ((s["slots"] as Json)["legal"] = { t: "stack", c: [] }), "legal"],
        ];
        for (const [name, change, said] of breaks) {
          ok(await upload(skinBundle("skins/fernlight", (f) => (renamed(`local-${name}-skin`, name)(f), edit(f, "skin.json", change)))));
          const shop = `b${name.replace(/-/g, "")}`;
          await studio(shop);
          ok(await installSkin(`local-${name}-skin`, db[shop]!));
          expect((await config(`${at(shop)}surface-config.json`)).skin, name).toBeUndefined();
          const state = await skinState(`local-${name}-skin`);
          expect(state.shops[0]?.wears, name).toBe(false);
          expect((state.shops[0]?.problems ?? []).map((q) => `${q.path} ${q.message}`).join(" | "), name).toContain(said);
        }
      }, 900_000);

      it("leaves out every rule of CSS that tries to leave its slot, in a real browser's parser", async () => {
        const slots = Object.fromEntries(HOSTILE_CSS.map((h, i) => [`header-${String(i)}`, h.css]));
        const { kept } = await filterInBrowser(slots, { container: "portal", appColors: ["--accent-soft"] });
        HOSTILE_CSS.forEach((h, i) => {
          const text = JSON.stringify(kept[`header-${String(i)}`] ?? []);
          for (const bad of h.mustNotKeep) expect(text, `${h.name}: ${bad}`).not.toContain(bad);
        });
      }, 120_000);
    });
  });
});
