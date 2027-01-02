import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// ログインなしで開いてよい画面。ここに無い画面は、URL を直接開いてもログイン画面へ移ること（2027-01-02、依頼者の指定）
const PUBLIC_PAGES = new Set([
  "page.tsx",
  "community/page.tsx",
  "shop/page.tsx",
  "links/page.tsx",
  "login/page.tsx",
  "register-complete/page.tsx",
  "legal/terms/page.tsx",
  "legal/privacy/page.tsx",
  "legal/tokushoho/page.tsx",
  "auth/verify/page.tsx",
  "auth/reset-password/page.tsx",
  "auth/email-change/page.tsx",
  "auth/email-change/verify/page.tsx",
]);

// dev-preview は手元だけの試し用（リポジトリに無い）
const pages = (readdirSync("src/app", { recursive: true }) as string[])
  .map((path) => path.replace(/\\/g, "/"))
  .filter((path) => path.endsWith("page.tsx") && !path.startsWith("dev-preview/"));

describe("画面のログイン確認", () => {
  it.each(pages.filter((p) => !PUBLIC_PAGES.has(p) && !p.startsWith("admin/")))("%s は未ログインなら /login へ移す", (path) => {
    const source = readFileSync(`src/app/${path}`, "utf8");
    expect(source).toMatch(/getSessionUser\(|auth\.getUser\(/);
    expect(source).toContain('if (!user) redirect("/login")');
  });

  it("管理画面は layout で管理者だけに絞る", () => {
    const source = readFileSync("src/app/admin/layout.tsx", "utf8");
    expect(source).toContain("isAdmin(");
    expect(source).toContain('redirect("/login")');
  });
});
