import { afterEach, describe, expect, it, vi } from "vitest";
import { geocodeAddress, resolveVenue } from "./geocode";

const respond = (items: [string, number, number][], ok = true) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok,
      json: async () => items.map(([title, lng, lat]) => ({ geometry: { coordinates: [lng, lat] }, properties: { title } })),
    })
  );

afterEach(() => vi.unstubAllGlobals());

describe("geocodeAddress", () => {
  it("番地まで一致した住所の位置を返す", async () => {
    respond([["福岡県福岡市中央区大名一丁目５番５号", 130.39, 33.58]]);
    expect(await geocodeAddress("福岡市中央区大名1-5-5")).toEqual({
      status: "ok",
      address: "福岡県福岡市中央区大名一丁目５番５号",
      lng: 130.39,
      lat: 33.58,
    });
  });

  it("町名までしか分からない・見つからないときは使わない", async () => {
    respond([["福岡県福岡市中央区大名", 130.39, 33.58]]);
    expect(await geocodeAddress("福岡市中央区大名99-1")).toEqual({ status: "not_found" });
    respond([]);
    expect(await geocodeAddress("UNPLAN FUKUOKA")).toEqual({ status: "not_found" });
  });

  it("検索が使えないときは、見つからないのとは区別する", async () => {
    respond([], false);
    expect(await geocodeAddress("福岡市中央区大名1-5-5")).toEqual({ status: "unavailable" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
    expect(await geocodeAddress("福岡市中央区大名1-5-5")).toEqual({ status: "unavailable" });
  });
});

describe("resolveVenue", () => {
  const current = { address: "福岡市中央区大名1-5-5", map_lng: 1, map_lat: 2 };

  it("住所が空なら位置も消す", async () => {
    expect(await resolveVenue("  ", current)).toEqual({ columns: { address: null, map_lng: null, map_lat: null } });
  });

  it("住所が同じなら調べ直さず、変わったら古い位置を使わない", async () => {
    respond([]);
    expect(await resolveVenue("福岡市中央区大名1-5-5 ", current)).toEqual({ columns: current });
    expect(fetch).not.toHaveBeenCalled();
    expect(await resolveVenue("福岡市中央区大名9-9-9", current)).toHaveProperty("error");
  });
});
