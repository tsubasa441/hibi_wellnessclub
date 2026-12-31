import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), isAdmin: vi.fn(), geocodeAddress: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => ({ auth: { getUser: mocks.getUser } }) }));
vi.mock("@/lib/admin", () => ({ isAdmin: mocks.isAdmin }));
vi.mock("@/lib/geocode", async (original) => ({ ...(await original<object>()), geocodeAddress: mocks.geocodeAddress }));

const { POST } = await import("./route");
const request = (address: unknown) => ({ json: async () => ({ address }) }) as unknown as NextRequest;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "admin-1" } } });
  mocks.isAdmin.mockResolvedValue(true);
});

describe("POST /api/admin/geocode", () => {
  it("未ログインは401、管理者以外は403で、検索しない", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await POST(request("福岡市中央区大名1-5-5"))).status).toBe(401);
    mocks.isAdmin.mockResolvedValueOnce(false);
    expect((await POST(request("福岡市中央区大名1-5-5"))).status).toBe(403);
    expect(mocks.geocodeAddress).not.toHaveBeenCalled();
  });

  it("空・見つからない住所は400、検索が使えないときは502", async () => {
    expect((await POST(request(" "))).status).toBe(400);
    mocks.geocodeAddress.mockResolvedValueOnce({ status: "not_found" });
    expect((await POST(request("x"))).status).toBe(400);
    mocks.geocodeAddress.mockResolvedValueOnce({ status: "unavailable" });
    expect((await POST(request("x"))).status).toBe(502);
  });

  it("見つかった住所と、立体地図の範囲内かどうかを返す", async () => {
    mocks.geocodeAddress.mockResolvedValueOnce({ status: "ok", address: "大名一丁目５番５号", lng: 130.392, lat: 33.585 });
    expect(await (await POST(request("大名"))).json()).toMatchObject({ address: "大名一丁目５番５号", onMap: true });
    mocks.geocodeAddress.mockResolvedValueOnce({ status: "ok", address: "渋谷一丁目１番１号", lng: 139.7, lat: 35.66 });
    expect((await (await POST(request("渋谷"))).json()).onMap).toBe(false);
  });
});
