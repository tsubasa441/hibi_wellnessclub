import { redirect } from "next/navigation";

// リンク集はトップページに移した（2026-12-26）。共有済みの URL が使えるように残す
export default function LinksPage() {
  redirect("/");
}
