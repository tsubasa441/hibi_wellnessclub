import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import EventTypeIcon from "@/components/EventTypeIcon";
import CheckInButton from "@/app/bookings/CheckInButton";
import RefreshAt from "@/components/RefreshAt";
import { getJstParts, getTodayJst } from "@/lib/date";
import { eventTypeLabel, formatEventDateShort } from "@/lib/eventLabels";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import { CHECKIN_CLOSES_AFTER_MINUTES, CHECKIN_OPENS_BEFORE_MINUTES, getCheckinWindow } from "@/lib/checkinWindow";
import { reconcilePendingPayPayBookings } from "@/lib/paypayReconcile";

type EventInfo = { title: string; start_at: string; end_at: string | null; location: string; event_type: string };
type BookingRaw = { id: string; event_id: string; checked_in_at: string | null; events: EventInfo | EventInfo[] | null };
type Booking = { id: string; event_id: string; checked_in_at: string | null; events: EventInfo };

function formatTime(iso: string) {
  const { hours: h, minutes } = getJstParts(new Date(iso));
  return `${h}:${String(minutes).padStart(2, "0")}`;
}

function eventEndMs(ev: EventInfo) {
  return ev.end_at ? new Date(ev.end_at).getTime() : new Date(ev.start_at).getTime() + 2 * 60 * 60 * 1000;
}

// 下ナビ中央の「チェックイン」。今日（JST）開催の予約を大きなボタンでチェックインできる
export default async function CheckinPage() {
  const supabase = createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  const fetchBookings = () =>
    supabase
      .from("bookings")
      .select("id, event_id, checked_in_at, events(title, start_at, end_at, location, event_type)")
      .eq("user_id", user.id)
      .eq("status", "confirmed");

  const [reconciled, firstRes] = await Promise.all([
    reconcilePendingPayPayBookings(supabase, user),
    fetchBookings(),
  ]);
  const data = reconciled > 0 ? (await fetchBookings()).data : firstRes.data;

  const nowMs = new Date().getTime();
  const today = getTodayJst();
  const upcoming: Booking[] = ((data ?? []) as unknown as BookingRaw[])
    .map((b) => {
      const ev = Array.isArray(b.events) ? b.events[0] : b.events;
      return ev ? { id: b.id, event_id: b.event_id, checked_in_at: b.checked_in_at, events: ev } : null;
    })
    .filter((b): b is Booking => b !== null && eventEndMs(b.events) > nowMs)
    .sort((a, b) => a.events.start_at.localeCompare(b.events.start_at));

  // 日付をまたぐイベント（0時台開始・23時開始など）も、チェックインの受付が始まっていれば（開始30分前から）本日の分として出す
  const todays = upcoming.filter(
    (b) => getTodayJst(new Date(b.events.start_at)) === today || getCheckinWindow(b.events.start_at).opensAt <= nowMs
  );
  const next = todays.length === 0 ? upcoming[0] ?? null : null;
  const nextEndMs = todays.length > 0 ? Math.min(...todays.map((b) => eventEndMs(b.events))) : null;

  return (
    <main lang={lang} className="relative min-h-screen app-bg pb-28">
      <RefreshAt at={nextEndMs ? new Date(nextEndMs).toISOString() : null} />
      <Header lang={lang} />

      <div className="max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <p className="font-dm text-xs text-ink-300 mb-5">
          {t(
            `会場に着いたら、イベントの開始${CHECKIN_OPENS_BEFORE_MINUTES}分前から開始${CHECKIN_CLOSES_AFTER_MINUTES}分後までの間にチェックインしてください。`,
            `When you arrive, please check in between ${CHECKIN_OPENS_BEFORE_MINUTES} minutes before and ${CHECKIN_CLOSES_AFTER_MINUTES} minutes after the event starts.`
          )}
        </p>

        {todays.length > 0 ? (
          <div className="space-y-4">
            {todays.map((booking) => (
              <div key={booking.id} className="bg-white -mx-4 sm:mx-0 px-4 py-5 sm:px-5">
                <Link href={`/events/${booking.event_id}`} className="flex items-start gap-3">
                  <EventTypeIcon type={booking.events.event_type} label={eventTypeLabel(lang, booking.events.event_type)} />
                  <div className="min-w-0">
                    <p className="font-outfit font-semibold text-base text-ink-700">{booking.events.title}</p>
                    <p className="font-dm text-sm text-ink-500 mt-1">
                      {getTodayJst(new Date(booking.events.start_at)) === today ? t("本日", "Today") : formatEventDateShort(lang, booking.events.start_at)}{" "}
                      {formatTime(booking.events.start_at)}
                      {booking.events.end_at ? ` ${t("〜", "–")} ${formatTime(booking.events.end_at)}` : t(" 開始", " start")}
                    </p>
                    <p className="font-dm text-xs text-ink-300">{booking.events.location}</p>
                  </div>
                </Link>
                <div className="mt-5">
                  <CheckInButton
                    lang={lang}
                    bookingId={booking.id}
                    startAt={booking.events.start_at}
                    endAt={booking.events.end_at}
                    checkedInAt={booking.checked_in_at}
                    size="lg"
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white -mx-4 sm:mx-0 p-8 text-center">
            <p className="font-dm text-sm text-ink-500">{t("本日チェックインできるイベントはありません", "There are no events to check in to today.")}</p>
            {next ? (
              <div className="mt-5 pt-5 border-t border-base-200">
                <p className="font-dm text-xs text-ink-300 mb-2">{t("次のご予約", "Your next booking")}</p>
                <Link href={`/events/${next.event_id}`} className="inline-flex items-center gap-3 text-left">
                  <EventTypeIcon type={next.events.event_type} label={eventTypeLabel(lang, next.events.event_type)} />
                  <div className="min-w-0">
                    <p className="font-outfit font-semibold text-sm text-ink-700">{next.events.title}</p>
                    <p className="font-dm text-xs text-ink-300">
                      {formatEventDateShort(lang, next.events.start_at)} {formatTime(next.events.start_at)}
                    </p>
                  </div>
                </Link>
              </div>
            ) : (
              <Link
                href="/events"
                className="inline-block mt-4 font-outfit text-sm font-medium text-white bg-ink-500 px-6 py-2.5 rounded-md hover:bg-base-200 hover:text-ink-700 transition"
              >
                {t("イベントを探す", "Find events")}
              </Link>
            )}
          </div>
        )}
      </div>

      <BottomNav lang={lang} />
    </main>
  );
}
