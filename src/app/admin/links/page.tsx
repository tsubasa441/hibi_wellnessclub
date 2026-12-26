export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdminPage } from "@/lib/admin";
import { getTodayJst } from "@/lib/date";
import type { LinkItem } from "@/lib/linkItems";
import LinkManager from "./LinkManager";

export default async function AdminLinksPage() {
  const supabase = createClient();
  await requireAdminPage(supabase);

  const { data, error } = await supabase
    .from("link_items")
    .select("id, title, url, event_date, is_visible")
    .order("event_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-cormorant text-2xl font-semibold text-ink-700">リンク集</h1>
        <Link
          href="/links"
          target="_blank"
          className="font-outfit text-xs text-sage-500 hover:text-sage-600 transition"
        >
          公開ページを見る
        </Link>
      </div>
      <p className="font-dm text-sm text-ink-400 mb-6">
        開催日を入れたリンクは、開催日の翌日に自動で消えます。
      </p>

      {error ? (
        <p className="font-dm text-sm text-ink-500">リンクを読み込めませんでした。時間をおいて再度お試しください。</p>
      ) : (
        <LinkManager links={(data ?? []) as LinkItem[]} today={getTodayJst()} />
      )}
    </div>
  );
}
