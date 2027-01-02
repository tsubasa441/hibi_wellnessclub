import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { checkAndAwardPendingPoints } from "@/lib/points";
import { checkAndAwardReferralReward } from "@/lib/referrals";
import { getRankByLevel, getNextRank } from "@/lib/ranks";
import { decrypt } from "@/lib/encrypt";
import AppFooter from "@/components/AppFooter";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import EventCard from "@/components/EventCard";
import LoadFailed, { loadFailedText } from "@/components/LoadFailed";
import ProfileCard from "@/components/ProfileCard";
import RefreshAt from "@/components/RefreshAt";
import RankUpModal from "./RankUpModal";
import { getJstParts } from "@/lib/date";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";

export default async function HomePage() {
  const supabase = createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  const now = new Date().toISOString();

  await Promise.all([
    checkAndAwardPendingPoints(supabase, user.id),
    checkAndAwardReferralReward(createServiceClient(), user.id),
  ]);

  const [profileRes, sessionRes, eventsRes, bookingsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "confirmed").not("checked_in_at", "is", null),
    supabase.from("events").select("*").eq("status", "published").gt("start_at", now).order("start_at", { ascending: true }),
    supabase
      .from("bookings")
      .select("id, event_id, events(title, start_at, end_at, location, event_type)")
      .eq("user_id", user.id)
      .eq("status", "confirmed"),
  ]);

  const profileRaw = profileRes.data;
  if (!profileRaw) return <LoadFailed lang={lang} />;

  const profile = {
    ...profileRaw,
    name: profileRaw.name ? decrypt(profileRaw.name) : profileRaw.name,
    name_roman: profileRaw.name_roman ? decrypt(profileRaw.name_roman) : profileRaw.name_roman,
  };
  const sessionCount = sessionRes.count ?? 0;
  const nextEvents = eventsRes.data ?? [];
  // 直近のイベント（2026-10-29 に「次回のイベント」から改名）も予約済みと同じく近い順に2件まで出し、3件以上あれば「ほかn件のイベントを見る」でイベント一覧へ（2026-10-25、依頼者の指定）
  const HOME_EVENT_LIMIT = 2;
  const shownEvents = nextEvents.slice(0, HOME_EVENT_LIMIT);
  const hiddenEvents = nextEvents.slice(HOME_EVENT_LIMIT);

  type BookedEvent = { title: string; start_at: string; end_at: string | null; location: string; event_type: string };
  type BookingRaw = {
    id: string;
    event_id: string;
    events: BookedEvent | BookedEvent[] | null;
  };
  type Booking = {
    id: string;
    event_id: string;
    events: BookedEvent;
  };
  const nowMs = new Date().getTime();
  const eventEndMs = (ev: BookedEvent) =>
    ev.end_at ? new Date(ev.end_at).getTime() : new Date(ev.start_at).getTime() + 2 * 60 * 60 * 1000;
  const upcomingBookings: Booking[] = ((bookingsRes.data ?? []) as unknown as BookingRaw[])
    .map((b) => {
      const ev = Array.isArray(b.events) ? b.events[0] : b.events;
      return ev ? { id: b.id, event_id: b.event_id, events: ev } : null;
    })
    .filter((b): b is Booking => b !== null && eventEndMs(b.events) > nowMs)
    .sort((a, b) => a.events.start_at.localeCompare(b.events.start_at));
  const nextEndMs = upcomingBookings.length > 0 ? Math.min(...upcomingBookings.map((b) => eventEndMs(b.events))) : null;
  // ホームには近い順に2件まで出し、3件以上あれば「ほかn件の予約を見る」で予約済みの画面へ（2026-10-24・25、依頼者の指定）
  const HOME_BOOKING_LIMIT = 2;
  const shownBookings = upcomingBookings.slice(0, HOME_BOOKING_LIMIT);
  const hiddenBookings = upcomingBookings.slice(HOME_BOOKING_LIMIT);

  const memberSince = profile.created_at
    ? (() => {
        const { year, month, day } = getJstParts(new Date(profile.created_at));
        return `${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}.${year}`;
      })()
    : "";

  const currentRank = getRankByLevel(profile.rank_level ?? 1);
  const nextRank = getNextRank(currentRank.level);
  const countToNext = nextRank ? nextRank.minCount - sessionCount : null;

  const rankNotifiedLevel = profile.rank_notified_level ?? 1;
  const showRankUpModal = (profile.rank_level ?? 1) > rankNotifiedLevel && rankNotifiedLevel > 0;

  return (
    <main lang={lang} className="relative min-h-screen app-bg flex flex-col">
      {showRankUpModal && <RankUpModal lang={lang} rank={currentRank} />}
      <RefreshAt at={nextEndMs ? new Date(nextEndMs).toISOString() : null} />
      <Header lang={lang} />

      <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8 space-y-5">

        {/* プロフィールカード */}
        <ProfileCard
          lang={lang}
          className="animate-fade-up animate-delay-100"
          memberSince={memberSince}
          displayName={profile.nickname || profile.name_roman || profile.name || "User"}
          sessionCount={sessionCount}
          points={profile.points ?? 0}
          currentRank={currentRank}
          nextRank={nextRank}
          countToNext={countToNext}
        />

        {/* 予約済みイベント */}
        {upcomingBookings.length > 0 && (
          <div className="animate-fade-up animate-delay-200">
            <h2 className="mb-3 font-zenkaku text-base font-bold text-ink-700 tracking-wide">{t("予約済みイベント", "Your bookings")}</h2>
            <div className="space-y-3">
              {shownBookings.map((booking) => (
                <EventCard key={booking.id} lang={lang} event={booking.events} href={`/events/${booking.event_id}`} />
              ))}
            </div>
            {hiddenBookings.length > 0 && (
              <ShowMoreLink href="/bookings" label={t(`ほか${hiddenBookings.length}件の予約を見る`, `View ${hiddenBookings.length} more`)} />
            )}
          </div>
        )}

        {/* 次回イベント */}
        <div className="animate-fade-up animate-delay-200">
          <h2 className="mb-3 font-zenkaku text-base font-bold text-ink-700 tracking-wide">{t("直近のイベント", "Upcoming events")}</h2>
          {nextEvents.length > 0 ? (
            <>
              <div className="space-y-3">
                {shownEvents.map((event) => (
                  <EventCard key={event.id} lang={lang} event={event} href={`/events/${event.id}`} />
                ))}
              </div>
              {hiddenEvents.length > 0 && (
                <ShowMoreLink href="/events" label={t(`ほか${hiddenEvents.length}件のイベントを見る`, `View ${hiddenEvents.length} more`)} />
              )}
            </>
          ) : (
            <div className="bg-white -mx-4 sm:mx-0 p-6 text-center">
              <p className="font-dm text-sm text-ink-300">{eventsRes.error ? loadFailedText(lang) : t("現在開催予定のイベントはありません", "There are no upcoming events right now.")}</p>
            </div>
          )}
        </div>

      </div>

      <AppFooter lang={lang} />
      <BottomNav lang={lang} />
    </main>
  );
}

// 3件目以降は、ホームでは開かずに一覧の画面（予約済み /bookings・イベントを探す /events）で見てもらう（2026-10-25、依頼者の指定）
function ShowMoreLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mt-3 flex items-center justify-center gap-1.5 min-h-11 rounded-full border border-base-300 bg-white font-outfit text-sm font-medium text-ink-700 hover:border-sage-300 transition"
    >
      {label}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
