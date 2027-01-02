import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { decrypt } from "@/lib/encrypt";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import { getRankByLevel } from "@/lib/ranks";
import { getJstParts } from "@/lib/date";
import AppFooter from "@/components/AppFooter";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import RankIcon from "@/components/RankIcon";
import SettingsMenu, { type SavedCard } from "@/components/SettingsMenu";

const iconProps = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const SHORTCUTS = [
  {
    href: "/bookings",
    label: "予約済み",
    labelEn: "My bookings",
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
        <path d="M9 16l2 2 4-4" />
      </svg>
    ),
  },
  {
    href: "/events",
    label: "イベントを探す",
    labelEn: "Find events",
    icon: (
      <svg {...iconProps}>
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.35-4.35" />
      </svg>
    ),
  },
  {
    href: "/support",
    label: "お問い合わせ",
    labelEn: "Contact us",
    icon: (
      <svg {...iconProps}>
        <path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z" />
        <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="2.2" />
      </svg>
    ),
  },
];

// 下ナビ「マイページ」。プロフィール・お問い合わせ・各種設定（設定は 2026-10-16 にヘッダーの設定ドロワーから移設）
export default async function MyPage() {
  const supabase = createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  const [{ data: profile }, { count: unreadSupport }] = await Promise.all([
    supabase
      .from("profiles")
      .select("nickname, name, name_roman, rank_level, created_at, card_brand, card_last4, card_exp_month, card_exp_year")
      .eq("id", user.id)
      .single(),
    supabase
      .from("support_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("sender", "admin")
      .is("read_by_user_at", null),
  ]);

  const nickname = profile?.nickname ?? "";
  const displayName =
    nickname ||
    (profile?.name_roman ? decrypt(profile.name_roman) : "") ||
    (profile?.name ? decrypt(profile.name) : "") ||
    "User";
  const rank = getRankByLevel(profile?.rank_level ?? 1);
  const memberSince = profile?.created_at
    ? (() => {
        const { year, month, day } = getJstParts(new Date(profile.created_at));
        return `${year}.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
      })()
    : "";
  const savedCard: SavedCard = profile?.card_last4
    ? {
        brand: profile.card_brand,
        last4: profile.card_last4,
        expMonth: profile.card_exp_month,
        expYear: profile.card_exp_year,
      }
    : null;

  return (
    <main lang={lang} className="relative min-h-screen app-bg flex flex-col">
      <Header lang={lang} />

      <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8 space-y-5">
        {/* プロフィール */}
        <section className="bg-white -mx-4 sm:mx-0 px-4 py-5 sm:px-5 flex items-center gap-4">
          <Image src="/images/default-avatar.svg" alt="" width={52} height={64} unoptimized className="w-[52px] h-16 shrink-0" />
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 text-sage-600 border border-sage-200 rounded-full px-2.5 py-0.5">
              <RankIcon level={rank.level} size={13} />
              <span className="font-outfit text-xs font-semibold">{rank.nameEn}</span>
              {lang === "ja" && <span className="font-outfit text-[10px] text-sage-600/70">（{rank.nameJa}）</span>}
            </div>
            <p className="font-outfit text-xl font-semibold text-ink-700 mt-1.5 truncate">{displayName}</p>
            {user.email && <p className="font-dm text-xs text-ink-300 truncate">{user.email}</p>}
            {memberSince && <p className="font-dm text-[11px] text-ink-300 mt-0.5">Member since {memberSince}</p>}
          </div>
        </section>

        {/* ショートカット */}
        {/* 1本の白い帯を細い線で3つに区切る（角丸なし。2026-10-24、依頼者の指定） */}
        <section className="bg-white -mx-4 sm:mx-0 grid grid-cols-3 divide-x divide-base-200">
          {SHORTCUTS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="relative py-4 flex flex-col items-center gap-2 text-ink-500 hover:bg-base-50 hover:text-ink-700 transition"
            >
              {s.href === "/support" && (unreadSupport ?? 0) > 0 && (
                <span
                  aria-label={t("運営からの未読の返信があります", "You have an unread reply from Hibi")}
                  className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-red-500"
                />
              )}
              {s.icon}
              <span className="font-outfit text-xs font-medium text-ink-700 text-center">{t(s.label, s.labelEn)}</span>
            </Link>
          ))}
        </section>

        <SettingsMenu lang={lang} nickname={nickname} email={user.email} savedCard={savedCard} />

      </div>

      <AppFooter lang={lang} />
      <BottomNav lang={lang} />
    </main>
  );
}
