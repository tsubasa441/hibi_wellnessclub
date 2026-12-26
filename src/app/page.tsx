export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import { createClient } from "@/lib/supabase/server";
import { getTodayJst } from "@/lib/date";
import { formatLinkDate, type LinkItem } from "@/lib/linkItems";
import AccountDeletedToast from "./AccountDeletedToast";

// 2026-12-26、依頼者の指定で、動画・紹介文・Program のトップからリンク集に置き換えた
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ accountDeleted?: string }>;
}) {
  const accountDeleted = (await searchParams).accountDeleted === "1";
  const supabase = createClient();
  // 管理者は RLS で全件読めるため、表示の条件はここでも絞る
  const { data } = await supabase
    .from("link_items")
    .select("id, title, url, event_date")
    .eq("is_visible", true)
    .or(`event_date.is.null,event_date.gte.${getTodayJst()}`)
    .order("event_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  const links = (data ?? []) as Pick<LinkItem, "id" | "title" | "url" | "event_date">[];

  return (
    <div className="bg-nav-bg min-h-svh flex flex-col">
      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-10 pb-16">
        {accountDeleted && <AccountDeletedToast />}

        <div className="text-center mb-10">
          <h1 className="flex justify-center">
            <Image src="/images/hibi-logo.png" alt="Hibi" width={540} height={236} priority className="h-9 w-auto" />
          </h1>
          <p className="font-dm text-xs text-ink-500 tracking-[0.1em] mt-1">wellness club</p>
          <p className="font-zenkaku text-sm text-ink-500 mt-5">イベントのお申し込みはこちらから</p>
        </div>

        {links.length > 0 ? (
          <ul className="space-y-3">
            {links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 min-h-16 bg-white border border-base-200 rounded-md px-5 py-3.5 text-ink-700 hover:bg-base-200 transition"
                >
                  <span className="min-w-0 flex-1">
                    {link.event_date && (
                      <span className="block font-outfit text-xs text-sage-600 mb-0.5">{formatLinkDate(link.event_date)}</span>
                    )}
                    <span className="block font-zenkaku font-bold text-[15px] leading-snug break-words">{link.title}</span>
                  </span>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-ink-400">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center font-zenkaku text-sm text-ink-400 py-10">現在受付中のイベントはありません</p>
        )}

        <Link
          href="/login"
          className="mt-10 flex items-center justify-center min-h-12 border border-ink-500 rounded-md px-5 font-dm text-sm text-ink-500 hover:bg-base-200 transition"
        >
          ログイン・新規登録
        </Link>
      </main>
      <Footer />
    </div>
  );
}
