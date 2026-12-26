import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { chainable } from "@/lib/testUtils/supabaseMock";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn(), isAdmin: vi.fn() }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({ auth: { getUser: mocks.getUser }, from: mocks.from }),
}));
vi.mock("@/lib/admin", () => ({ isAdmin: mocks.isAdmin }));

const { POST } = await import("./route");
const { PATCH, DELETE } = await import("./[id]/route");

const BODY = { title: "朝ヨガ", url: "https://forms.gle/abc", eventDate: "2999-01-18", isVisible: true };
const ROW = { title: "朝ヨガ", url: "https://forms.gle/abc", event_date: "2999-01-18", is_visible: true };
const params = { params: Promise.resolve({ id: "link-1" }) };
const request = (body: unknown = BODY) => ({ json: async () => body }) as unknown as NextRequest;

const handlers = [
  ["POST", () => POST(request())],
  ["PATCH", () => PATCH(request(), params)],
  ["DELETE", () => DELETE(request(), params)],
] as const;

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "admin-1" } } });
  mocks.isAdmin.mockResolvedValue(true);
});

describe.each(handlers)("%s /api/admin/links", (_name, call) => {
  it("未ログインは401、管理者以外は403で、DBに触らない", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await call()).status).toBe(401);
    mocks.isAdmin.mockResolvedValueOnce(false);
    expect((await call()).status).toBe(403);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("DBのエラーは500を返す", async () => {
    mocks.from.mockReturnValueOnce(chainable({ data: null, error: { message: "x" } }));
    expect((await call()).status).toBe(500);
  });
});

describe("保存する内容", () => {
  it("POST は検証した値だけを追加する", async () => {
    const insert = vi.fn();
    mocks.from.mockReturnValueOnce(chainable({ error: null }, { insert }));
    expect((await POST(request({ ...BODY, id: "x" }))).status).toBe(200);
    expect(insert).toHaveBeenCalledWith(ROW);
  });

  it("不正な入力は400で、DBに触らない", async () => {
    expect((await POST(request({ ...BODY, url: "javascript:alert(1)" }))).status).toBe(400);
    expect((await PATCH(request({ ...BODY, title: "" }), params)).status).toBe(400);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("PATCH は対象の行だけを更新し、無ければ404を返す", async () => {
    const update = vi.fn();
    const eq = vi.fn();
    mocks.from.mockReturnValueOnce(chainable({ data: [{ id: "link-1" }], error: null }, { update, eq }));
    expect((await PATCH(request(), params)).status).toBe(200);
    expect(update).toHaveBeenCalledWith(ROW);
    expect(eq).toHaveBeenCalledWith("id", "link-1");

    mocks.from.mockReturnValueOnce(chainable({ data: [], error: null }));
    expect((await PATCH(request(), params)).status).toBe(404);
  });

  it("DELETE は対象の行だけを削除する", async () => {
    const eq = vi.fn();
    mocks.from.mockReturnValueOnce(chainable({ error: null }, { eq }));
    expect((await DELETE(request(), params)).status).toBe(200);
    expect(eq).toHaveBeenCalledWith("id", "link-1");
  });
});
