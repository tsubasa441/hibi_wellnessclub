"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function AdminNav() {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="nm-nav-top">
      {/* スマホ幅ではロゴの下にリンクを並べ、各リンクの途中で改行しない */}
      <div className="max-w-3xl mx-auto px-5 py-4 sm:px-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/admin/events" className="font-outfit text-xl font-medium text-ink-700 tracking-wide whitespace-nowrap">
          Hibi Admin
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 whitespace-nowrap">
          <Link href="/admin/events" className="font-outfit text-xs text-ink-700 hover:text-ink-800 transition">
            イベント
          </Link>
          <Link href="/admin/support" className="font-outfit text-xs text-ink-700 hover:text-ink-800 transition">
            お問い合わせ
          </Link>
          <Link href="/admin/links" className="font-outfit text-xs text-ink-700 hover:text-ink-800 transition">
            リンク集
          </Link>
          <Link href="/home" className="font-outfit text-xs text-ink-700 hover:text-ink-800 transition">
            ユーザー画面へ
          </Link>
          <button
            onClick={handleLogout}
            className="font-outfit text-xs text-ink-700 hover:text-ink-800 transition"
          >
            ログアウト
          </button>
        </div>
      </div>
    </header>
  );
}
