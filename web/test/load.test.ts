import { describe, expect, it, vi } from "vitest";
import { listCases, loadCase } from "../src/lib/load.ts";
import { diskFetch } from "./helpers.ts";

const json = (body: unknown, init: ResponseInit = {}): Response =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });

describe("loadCase", () => {
  it("loads a case and its map", async () => {
    const l = await loadCase("tiny", diskFetch);
    expect(l?.file.id).toBe("tiny");
    expect(l?.map.size).toBe(3);
  });

  it("returns null on 404", async () => {
    expect(await loadCase("nope", diskFetch)).toBeNull();
  });

  it("loadCase treats an HTML response as not found", async () => {
    const html: typeof fetch = async () =>
      new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } });
    expect(await loadCase("tiny", html)).toBeNull();
  });

  it("returns null when the JSON does not parse", async () => {
    const bad: typeof fetch = async () => json("{not json");
    expect(await loadCase("tiny", bad)).toBeNull();
  });

  it("returns null for a case file missing people or clues", async () => {
    for (const drop of ["people", "clues", "start"]) {
      const f: typeof fetch = async (u) => {
        const res = await diskFetch(u);
        if (!String(u).startsWith("/cases/")) return res;
        const body = (await res.json()) as Record<string, unknown>;
        delete body[drop];
        return json(body);
      };
      expect(await loadCase("tiny", f)).toBeNull();
    }
  });

  it("returns null on an id mismatch", async () => {
    expect(await loadCase("tiny-3", async (u) => diskFetch(String(u).replace("tiny-3", "tiny")))).toBeNull();
  });

  it("returns null and logs when the map is unknown", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const f: typeof fetch = async (u) => {
      const url = String(u);
      if (url.startsWith("/maps/")) return new Response("no", { status: 404 });
      return diskFetch(url);
    };
    expect(await loadCase("tiny", f)).toBeNull();
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });

  it("returns null when the map is not a valid map", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const f: typeof fetch = async (u) => (String(u).startsWith("/maps/") ? json({ id: "tiny-3" }) : diskFetch(u));
    expect(await loadCase("tiny", f)).toBeNull();
    err.mockRestore();
  });
});

describe("listCases", () => {
  it("returns the ids from the index", async () => {
    expect(await listCases(async () => json(["2026-12-14", "2026-12-15"]))).toEqual(["2026-12-14", "2026-12-15"]);
  });
  it("returns [] when the index is missing or not JSON", async () => {
    expect(await listCases(async () => new Response("x", { status: 404 }))).toEqual([]);
    expect(
      await listCases(async () => new Response("<!doctype html>", { headers: { "content-type": "text/html" } })),
    ).toEqual([]);
  });
});
