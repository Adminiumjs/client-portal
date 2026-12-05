import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { configBase } from "../staffConnection.ts";
import { mountBase, mountKey, mountSuffix } from "./mountKey.ts";

const BAKED = "/apps/clients/customer/";
const at = (pathname: string, baked = BAKED) => mountKey("client-portal-locale", mountBase(baked, pathname));

describe("a storage key per install of the clients' pages", () => {
  it("keeps the old key on the bare mount, so what people chose survives the update", () => {
    expect(at("/apps/clients/customer/")).toBe("client-portal-locale");
    expect(at("/apps/clients/customer/my-visits")).toBe("client-portal-locale");
  });
  it("gives a later install's mount its own key, deep links included", () => {
    expect(at("/apps/clients/ashgrove/customer/")).toBe("client-portal-locale:ashgrove");
    expect(at("/apps/clients/ashgrove/customer/my-visits")).toBe("client-portal-locale:ashgrove");
    expect(at("/apps/clients/harbour/customer/")).not.toBe(at("/apps/clients/ashgrove/customer/"));
  });
  it("keeps the bare key on a mapped domain, for the demo and a standalone build", () => {
    expect(at("/my-visits")).toBe("client-portal-locale");
    expect(at("/demo/client-portal/app/", "/demo/client-portal/app/")).toBe("client-portal-locale");
    expect(mountSuffix("/")).toBe("");
  });
  it("finds the same install as the staff side's configBase, on every kind of path", () => {
    const paths = ["/", "/my-visits", "/apps/clients/customer/", "/apps/clients/customer/my-visits", "/apps/clients/ashgrove/customer/", "/apps/clients/ashgrove/staff/", "/apps/clients/staff/customer/", "/apps/other/ashgrove/customer/"];
    for (const baked of [BAKED, "/apps/clients/staff/", "/demo/client-portal/app/", "/"]) {
      for (const path of paths) expect(mountSuffix(mountBase(baked, path)), `${baked} at ${path}`).toBe(mountSuffix(configBase(baked, path)));
    }
  });
});

describe("every key the app keeps in the browser", () => {
  // The language: each install's own. A key written as a bare literal
  // would be shared by every install on the host.
  it("is made by mountKey, never written bare", () => {
    const root = fileURLToPath(new URL("..", import.meta.url));
    const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    const keys: string[] = [];
    const bare: string[] = [];
    for (const f of files) {
      const src = readFileSync(join(root, f), "utf8");
      for (const m of src.matchAll(/(mountKey\(\s*)?"(client-portal-[a-z-]+)"/g)) (m[1] === undefined ? bare : keys).push(`${f}: ${m[2]!}`);
    }
    expect(bare).toEqual([]);
    expect(keys.map((k) => k.split(": ")[1]).sort()).toEqual(["client-portal-locale"]);
  });
});
