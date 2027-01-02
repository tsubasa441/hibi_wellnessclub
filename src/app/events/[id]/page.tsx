import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { reconcilePendingPayPayBookings } from "@/lib/paypayReconcile";
import BookingButton from "./BookingButton";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import { getJstParts } from "@/lib/date";
import { eventTypeLabel, formatEventDate } from "@/lib/eventLabels";
import { getLang } from "@/lib/getLang";
import { pickText, type Lang } from "@/lib/lang";

function fmt12(d: Date): string {
  const { hours: h, minutes } = getJstParts(d);
  const m = String(minutes).padStart(2, "0");
  const ampm = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${ampm}`;
}

function formatTimeRange(lang: Lang, startStr: string, endStr?: string | null): string {
  const start = fmt12(new Date(startStr));
  return endStr ? `${start} ${lang === "en" ? "–" : "〜"} ${fmt12(new Date(endStr))}` : start;
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createClient();

  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  // bookings の SELECT RLS は本人の行のみ許可のため、他人の予約も含めた残席数は service_role で数える
  const fetchBookedCount = () =>
    createServiceClient().from("bookings").select("*", { count: "exact", head: true }).eq("event_id", id).eq("status", "confirmed");
  const fetchUserBooking = () =>
    supabase.from("bookings").select("*").eq("event_id", id).eq("user_id", user.id).eq("status", "confirmed").single();

  // 待ち時間を減らすため、PayPay 予約の照会と各種取得を同時に走らせる
  const [reconciled, { data: event }, countRes, { data: eventOptions }, bookingRes, { data: waitlistEntry }] = await Promise.all([
    reconcilePendingPayPayBookings(supabase, user, { eventId: id }),
    supabase.from("events").select("*").eq("id", id).single(),
    fetchBookedCount(),
    supabase
      .from("event_options")
      .select("id, label, choices, multi_select, required, sort_order")
      .eq("event_id", id)
      .order("sort_order", { ascending: true }),
    fetchUserBooking(),
    // 自分のキャンセル待ち（RLS で本人の行のみ）
    supabase.from("event_waitlist").select("id").eq("event_id", id).eq("user_id", user.id).maybeSingle(),
  ]);

  if (!event) notFound();

  // 照会で pending 予約の状態が変わりうる場合だけ、残席数と自分の予約を取り直す
  let bookedCount = countRes.count;
  let userBooking = bookingRes.data;
  if (reconciled > 0) {
    const [freshCount, freshBooking] = await Promise.all([fetchBookedCount(), fetchUserBooking()]);
    bookedCount = freshCount.count;
    userBooking = freshBooking.data;
  }

  const remaining = event.capacity - (bookedCount ?? 0);
  const isSoldOut = remaining <= 0;

  return (
    <main lang={lang} className="relative min-h-screen app-bg pb-24">
      <Header lang={lang} />

      <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10">
        <div className="bg-white -mx-4 sm:mx-0 overflow-hidden animate-fade-up animate-delay-100">
          {/* Hero */}
          <div className="bg-gradient-to-br from-sage-500 via-sage-400 to-sage-300 px-6 py-5 text-white">
            <span className="inline-flex items-center text-xs font-noto font-medium px-3 py-1 rounded-full mb-4 bg-sage-100 text-ink-700">
              {eventTypeLabel(lang, event.event_type)}
            </span>
            <h1 className="font-noto text-2xl font-semibold leading-snug">{event.title}</h1>
          </div>

          {/* Details */}
          <div className="px-6 py-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-base-100 p-4">
                <p className="font-noto text-xs text-ink-400 mb-1">{t("日時", "Date & time")}</p>
                <p className="font-noto text-sm font-medium text-ink-700">{formatEventDate(lang, event.start_at)}</p>
                <p className="font-noto text-sm font-medium text-ink-700">{formatTimeRange(lang, event.start_at, event.end_at)}</p>
              </div>
              <div className="bg-base-100 p-4">
                <p className="font-noto text-xs text-ink-400 mb-1">{t("場所", "Location")}</p>
                <p className="font-noto text-sm font-medium text-ink-700">{event.location}</p>
              </div>
              <div className="bg-base-100 p-4">
                <p className="font-noto text-xs text-ink-400 mb-1">{t("参加費", "Fee")}</p>
                <p className="font-noto text-lg font-bold text-ink-700">
                  {event.price === 0 ? t("無料", "Free") : `¥${event.price.toLocaleString()}`}
                </p>
              </div>
              <div className="bg-base-100 p-4">
                <p className="font-noto text-xs text-ink-400 mb-1">{t("予約状況", "Bookings")}</p>
                <p className={`font-noto text-lg font-bold ${isSoldOut ? "text-red-500" : remaining <= 3 ? "text-amber-600" : "text-ink-700"}`}>
                  {isSoldOut ? t("満席", "Full") : t(`${bookedCount ?? 0} / ${event.capacity} 名`, `${bookedCount ?? 0} / ${event.capacity}`)}
                </p>
              </div>
            </div>

            {event.meeting_place && (
              <div className="bg-base-100 p-4">
                <p className="font-noto text-xs text-ink-400 mb-1">{t("集合場所", "Meeting point")}</p>
                <p className="font-noto text-sm font-medium text-ink-700">{event.meeting_place}</p>
              </div>
            )}

            {event.description && (
              <div>
                <p className="font-noto text-xs text-ink-400 mb-2">{t("イベント詳細", "About this event")}</p>
                <p className="font-noto text-sm text-ink-500 leading-relaxed">{event.description}</p>
              </div>
            )}

            {event.belongings && (
              <div>
                <p className="font-noto text-xs text-ink-400 mb-2">{t("持ち物", "What to bring")}</p>
                <p className="font-noto text-sm text-ink-500 leading-relaxed whitespace-pre-wrap">{event.belongings}</p>
              </div>
            )}

            {event.remarks && (
              <div>
                <p className="font-noto text-xs text-ink-400 mb-2">{t("備考", "Notes")}</p>
                <p className="font-noto text-sm text-ink-500 leading-relaxed whitespace-pre-wrap">{event.remarks}</p>
              </div>
            )}

            <div className="bg-base-100 border border-sage-200 p-4 text-sm text-ink-700">
              <p className="font-noto font-semibold mb-1">{t("キャンセルポリシー", "Cancellation policy")}</p>
              <ul className="font-noto space-y-0.5">
                <li>{t("・イベント当日までキャンセル可能です", "• You can cancel up to the day of the event")}</li>
                <li>{t("・2日前まで：全額返金", "• Up to 2 days before: full refund")}</li>
                <li>{t("・前日・当日：返金対象外（キャンセル料100%）。使ったポイントは払い戻し", "• The day before or the day of the event: no refund (100% cancellation fee). Points you used are returned")}</li>
                <li>{t("・悪天候等による中止：時期を問わず全額返金", "• If Hibi cancels the event (e.g. bad weather): full refund at any time")}</li>
              </ul>
            </div>

            <BookingButton
              lang={lang}
              event={event}
              user={user}
              userBooking={userBooking}
              isSoldOut={isSoldOut}
              isWaitlisted={Boolean(waitlistEntry)}
              options={eventOptions ?? []}
            />
          </div>
        </div>
      </div>
      <BottomNav lang={lang} />
    </main>
  );
}
