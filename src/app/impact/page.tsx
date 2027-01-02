import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import AppFooter from "@/components/AppFooter";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import LoadFailed from "@/components/LoadFailed";
import RankGuideModal from "@/components/RankGuideModal";
import ReferralShare from "@/app/impact/ReferralShare";
import GrowthRings from "@/app/impact/GrowthRings";
import ReachRipple from "@/app/impact/ReachRipple";
import { getRankByLevel, getNextRank } from "@/lib/ranks";
import { countReferralReach } from "@/lib/referrals";
import { createServiceClient } from "@/lib/supabase/service";
import { getYearMonthJst, getJstParts } from "@/lib/date";
import { monthName } from "@/lib/eventLabels";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";

// ---- バッジ型定義 ----
type BadgeRow = {
  id: string;
  name: string;
  description: string;
  condition_type: string;
  condition_value: number;
};

type UserBadgeRow = {
  badge_id: string;
  period: string;
  badges: BadgeRow | BadgeRow[];
};

// ---- バッジのスタンプ（Server Component） ----
// 取得済みは塗り（クラス初参加は種別の色）、未取得は点線の輪
function BadgeStamp({ mark, name, earned, earnedLabel, earnedClass }: { earnedLabel: string; mark: string; name: string; earned: boolean; earnedClass: string }) {
  return (
    <li className="flex flex-col items-center gap-1.5 min-w-0">
      <span
        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-outfit font-semibold text-xs ${
          earned ? `${earnedClass} text-white` : "border-[1.5px] border-dashed border-base-300 text-ink-400"
        }`}
      >
        {mark}
      </span>
      <span className={`font-outfit text-[10px] leading-tight text-center ${earned ? "text-ink-700 font-medium" : "text-ink-400"}`}>
        {name}
      </span>
      <span className="sr-only">{earnedLabel}</span>
    </li>
  );
}

export default async function ImpactPage() {
  const supabase = createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  const now = new Date();
  const thisMonth = getYearMonthJst(now);

  const [
    { data: profile },
    { data: bookings },
    { data: userBadges },
    { data: allBadges },
    referralReach,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("bookings")
      .select("*, events(event_type, start_at, title)")
      .eq("user_id", user.id)
      .eq("status", "confirmed")
      .order("created_at", { ascending: false }),
    supabase
      .from("user_badges")
      .select("badge_id, period, badges(*)")
      .eq("user_id", user.id),
    supabase.from("badges").select("*"),
    countReferralReach(createServiceClient(), user.id),
  ]);

  if (!profile) return <LoadFailed lang={lang} />;

  // チェックイン済みの予約のみを「参加」としてカウントする
  const checkedInBookings = (bookings ?? []).filter(
    (b: { checked_in_at: string | null }) => b.checked_in_at != null
  );
  const totalCount = checkedInBookings.length;

  // ---- ランク計算 ----
  const currentRank = getRankByLevel(profile?.rank_level ?? 1);
  const nextRank = getNextRank(currentRank.level);
  const countToNext = nextRank ? nextRank.minCount - totalCount : null;

  // ---- 紹介 ----
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const referralUrl = `${siteUrl}/login?ref=${profile?.referral_code}`;

  // ---- バッジ集計 ----
  // 今月獲得済みバッジ ID
  const earnedThisMonthIds = new Set(
    (userBadges ?? [])
      .filter((ub) => (ub as unknown as UserBadgeRow).period === thisMonth)
      .map((ub) => (ub as unknown as UserBadgeRow).badge_id)
  );

  // condition_type + conditionValue でバッジを検索するヘルパー
  function findBadge(conditionType: string, value: number): BadgeRow | null {
    return (
      (allBadges ?? []).find(
        (b: BadgeRow) => b.condition_type === conditionType && b.condition_value === value
      ) ?? null
    );
  }

  function isEarned(conditionType: string, value: number): boolean {
    const b = findBadge(conditionType, value);
    return b ? earnedThisMonthIds.has(b.id) : false;
  }

  // ---- スタンプカード（11個） ----
  const STAMPS = [
    { conditionType: "monthly_first_running",  value: 1, mark: "Run",  name: "Running",  earnedClass: "bg-event-running" },
    { conditionType: "monthly_first_yoga",     value: 1, mark: "Yoga", name: "Yoga",     earnedClass: "bg-event-yoga" },
    { conditionType: "monthly_first_training", value: 1, mark: "Trn",  name: "Training", earnedClass: "bg-event-training" },
    { conditionType: "monthly_first_boxing",   value: 1, mark: "Box",  name: "Boxing",   earnedClass: "bg-event-boxing" },
    { conditionType: "monthly_first_pilates",  value: 1, mark: "Pil",  name: "Pilates",  earnedClass: "bg-event-pilates" },
    { conditionType: "monthly_first_agriculture", value: 1, mark: "Agri", name: "Agriculture", earnedClass: "bg-event-agriculture" },
    { conditionType: "monthly_event_count",    value: 3, mark: "×3",   name: t("3回参加", "3 events"),  earnedClass: "bg-sage-600" },
    { conditionType: "monthly_event_count",    value: 5, mark: "×5",   name: t("5回参加", "5 events"),  earnedClass: "bg-sage-600" },
    { conditionType: "monthly_referral_count", value: 1, mark: t("1人", "1"),  name: t("1人招待", "1 friend"),  earnedClass: "bg-ink-500" },
    { conditionType: "monthly_referral_count", value: 3, mark: t("3人", "3"),  name: t("3人招待", "3 friends"),  earnedClass: "bg-ink-500" },
    { conditionType: "monthly_referral_count", value: 5, mark: t("5人", "5"),  name: t("5人招待", "5 friends"),  earnedClass: "bg-ink-500" },
  ];

  // ---- 今月獲得したバッジの数とボーナス（3個:100pt / 5個:200pt / 8個:300pt / 10個:400pt、最高ティアのみ翌月1日に付与。src/lib/points.ts と合わせる） ----
  const earnedBadgeCount = (userBadges ?? []).filter(
    (ub) => (ub as unknown as UserBadgeRow).period === thisMonth
  ).length;
  const BADGE_BONUS_TIERS = [
    { count: 3, points: 100 },
    { count: 5, points: 200 },
    { count: 8, points: 300 },
    { count: 10, points: 400 },
  ];
  const BONUS_SLOTS = 10;
  const nextBonusTier = BADGE_BONUS_TIERS.find((tier) => earnedBadgeCount < tier.count) ?? null;
  const achievedBonusTier = [...BADGE_BONUS_TIERS].reverse().find((tier) => earnedBadgeCount >= tier.count) ?? null;
  const bonusSlots = Array.from({ length: BONUS_SLOTS }, (_, i) => ({
    filled: i < earnedBadgeCount,
    tier: BADGE_BONUS_TIERS.find((tier) => tier.count === i + 1) ?? null,
  }));

  // ---- 年輪：次のランクへの進み具合 ----
  const rankProgress = nextRank
    ? (totalCount - currentRank.minCount) / Math.max(nextRank.minCount - currentRank.minCount, 1)
    : 1;
  const month = getJstParts(now).month;
  const badgeHeading = t(`${month}月のバッジ`, `${monthName(month)} badges`);

  return (
    <main lang={lang} className="relative min-h-screen app-bg flex flex-col">
      <Header lang={lang} />

      <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8 space-y-5">

        {/* 年輪：ランクと累計参加 */}
        <section aria-label={t("あなたの年輪", "Your growth rings")} className="bg-sage-600 text-white -mx-4 sm:mx-0 px-4 py-4 sm:px-8 sm:py-6 overflow-hidden animate-fade-up animate-delay-100">
          {/* スマホも横並びにして高さを詰める（2026-10-24、高いとの指摘で縦並びから変更） */}
          <div className="flex items-center gap-4 sm:gap-8">
            <GrowthRings lang={lang} level={currentRank.level} progress={rankProgress} />
            <div className="min-w-0 flex-1 flex flex-col gap-2 sm:gap-2.5 text-left">
              <div>
                <p className="font-outfit text-xs text-white/80">{t("いまのランク", "Current rank")}</p>
                <p className="font-outfit text-2xl font-semibold leading-tight">
                  {currentRank.nameEn}
                  {lang === "ja" && <span className="text-base font-normal text-white/80 ml-1.5">{currentRank.nameJa}</span>}
                </p>
              </div>
              <div className="flex items-end gap-2">
                <span className="font-bebas text-5xl sm:text-6xl leading-[0.8]">{totalCount}</span>
                <span className="font-outfit text-sm pb-1">{t("回、体を動かしました", totalCount === 1 ? "event attended" : "events attended")}</span>
              </div>
              <p className="font-dm text-sm text-white">
                {nextRank && countToNext !== null && countToNext > 0
                  ? t(`あと${countToNext}回で ${nextRank.nameEn}（${nextRank.nameJa}）`, `${countToNext} more ${countToNext === 1 ? "event" : "events"} to reach ${nextRank.nameEn}`)
                  : t("最高ランクに到達しています", "You have reached the highest rank")}
              </p>
              <div className="flex items-center gap-4 pt-1">
                <span className="font-outfit text-sm bg-white/15 rounded-full px-3 py-1">
                  <span className="font-semibold">{profile?.points ?? 0}</span> pt
                </span>
                <RankGuideModal
                  lang={lang}
                  currentLevel={currentRank.level}
                  triggerClassName="font-dm text-xs text-white underline underline-offset-2 hover:text-sage-50 transition"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 今月のバッジ：スタンプカード */}
        <section aria-label={badgeHeading} className="bg-white -mx-4 sm:mx-0 px-4 py-5 sm:px-7 animate-fade-up animate-delay-200">
          <h2 className="font-outfit font-semibold text-base text-ink-700 mb-4">{badgeHeading}</h2>

          {/* 11個。スマホは4列（4・4・3）、sm 以上は6列（種別の6個と、回数・招待の5個） */}
          <ul className="grid grid-cols-4 sm:grid-cols-6 gap-x-2 gap-y-4">
            {STAMPS.map((s) => (
              <BadgeStamp
                key={`${s.conditionType}-${s.value}`}
                mark={s.mark}
                name={s.name}
                earned={isEarned(s.conditionType, s.value)}
                earnedLabel={isEarned(s.conditionType, s.value) ? t("獲得済み", "Earned") : t("未獲得", "Not earned yet")}
                earnedClass={s.earnedClass}
              />
            ))}
          </ul>

          {/* バッジボーナス：10マスの目盛り（3・5・8・10個目にボーナス。11個でも最高は10個の400pt） */}
          <div className="mt-6 pt-5 border-t border-base-200">
            <div className="flex items-baseline justify-between mb-2">
              <p className="font-outfit text-sm font-medium text-ink-700">{t("バッジボーナス", "Badge bonus")}</p>
              <p className="font-dm text-xs text-ink-400">
                {nextBonusTier
                  ? t(`あと${nextBonusTier.count - earnedBadgeCount}個で${nextBonusTier.points}pt`, `${nextBonusTier.count - earnedBadgeCount} more ${nextBonusTier.count - earnedBadgeCount === 1 ? "badge" : "badges"} for ${nextBonusTier.points}pt`)
                  : t(`${achievedBonusTier?.points}pt 確定`, `${achievedBonusTier?.points}pt earned`)}
              </p>
            </div>
            <ol className="grid grid-cols-10 gap-1" aria-label={t(`今月の獲得バッジ ${earnedBadgeCount}個`, `Badges earned this month: ${earnedBadgeCount}`)}>
              {bonusSlots.map((slot, i) => (
                <li key={i} className="flex flex-col items-center gap-1">
                  <span className={`h-2.5 w-full ${slot.filled ? "bg-sage-600" : "bg-base-200"}`} />
                  <span className={`font-outfit text-[10px] h-3 ${slot.tier ? (slot.filled ? "text-sage-600 font-semibold" : "text-ink-400") : "text-transparent"}`}>
                    {slot.tier ? `${slot.tier.points}` : "-"}
                  </span>
                </li>
              ))}
            </ol>
            <p className="font-dm text-xs text-ink-400 mt-1">{t("獲得したバッジの数に応じて、翌月1日にポイントが届きます", "Bonus points for your badges arrive on the 1st of next month")}</p>
          </div>
        </section>

        {/* あなたから広がった幸せ・招待 */}
        <section aria-label={t("あなたから広がった幸せ", "Happiness you have spread")} className="bg-white -mx-4 sm:mx-0 px-4 py-5 sm:px-7 animate-fade-up">
          <div className="flex items-center gap-4">
            <ReachRipple lang={lang} count={referralReach} />
            <div className="min-w-0">
              <p className="font-bebas text-6xl leading-[0.85] text-sage-600">{referralReach}</p>
              <p className="font-outfit text-sm font-medium text-ink-700 mt-1">
                {t(<>あなたから広がった<span className="inline-block">幸せの数</span></>, "People you have shared happiness with")}
              </p>
              <p className="font-dm text-xs text-ink-400 mt-1">
                {referralReach > 0 ? t("あなたが誘った人と、その先に広がった人です", "Friends you invited, and the friends they invited") : t("最初の1人を誘ってみませんか", "Why not invite your first friend?")}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-base-200">
            <p className="font-outfit font-semibold text-base text-ink-700">{t("大切な人を、新しい日常へ", "Bring along someone you care about")}</p>
            <ol className="mt-3 space-y-2">
              {[
                t("あなたの紹介リンクを友達に送る", "Send your invite link to a friend"),
                t("友達がリンクから登録し、初めてのイベントにチェックイン", "Your friend signs up with the link and checks in to their first event"),
                t("あなたと友達に、それぞれ200ptが届く", "You and your friend each receive 200pt"),
              ].map((step, i) => (
                <li key={step} className="flex items-start gap-2.5 font-dm text-sm text-ink-500">
                  <span className="w-5 h-5 shrink-0 rounded-full bg-sage-100 text-ink-700 font-outfit text-xs font-semibold flex items-center justify-center mt-px">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-center justify-between gap-3 bg-base-100 px-4 py-3">
              <span className="font-dm text-xs text-ink-400">{t("あなたの紹介コード", "Your referral code")}</span>
              <span className="font-outfit font-semibold text-lg text-ink-700 tracking-widest">{profile?.referral_code}</span>
            </div>
            <div className="mt-3">
              <ReferralShare lang={lang} referralUrl={referralUrl} code={profile?.referral_code ?? ""} />
            </div>
          </div>
        </section>

      </div>
      <AppFooter lang={lang} />
      <BottomNav lang={lang} />
    </main>
  );
}
