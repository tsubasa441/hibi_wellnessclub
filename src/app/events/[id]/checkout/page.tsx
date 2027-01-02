import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import CheckoutForm from "./CheckoutForm";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import { getJstParts } from "@/lib/date";
import { formatEventDate } from "@/lib/eventLabels";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import { buildOptionSelections, EventOptionRow } from "@/lib/eventValidation";

function formatTime12(iso: string): string {
  const { hours: h, minutes } = getJstParts(new Date(iso));
  return `${h % 12 || 12}:${String(minutes).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function parseOpts(raw: string | undefined) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ opts?: string }>;
}) {
  const { id } = await params;
  const { opts } = await searchParams;
  const supabase = createClient();

  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  // bookings の SELECT RLS は本人の行のみ許可のため、他人の予約も含めた残席数は service_role で数える
  const [{ data: event }, { count: bookedCount }, { data: profile }, { data: eventOptions }, { data: existingBooking }] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).single(),
    createServiceClient().from("bookings").select("*", { count: "exact", head: true }).eq("event_id", id).eq("status", "confirmed"),
    supabase.from("profiles").select("points, card_brand, card_last4, card_exp_month, card_exp_year").eq("id", user.id).single(),
    supabase
      .from("event_options")
      .select("id, label, choices, multi_select, required, sort_order")
      .eq("event_id", id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("bookings")
      .select("id")
      .eq("event_id", id)
      .eq("user_id", user.id)
      .eq("status", "confirmed")
      .single(),
  ]);

  if (!event) notFound();

  const submittedOptions = parseOpts(opts);
  const { error: optionError, selections: optionSelections } = buildOptionSelections(
    (eventOptions ?? []) as EventOptionRow[],
    submittedOptions
  );
  // 必須の選択項目が未回答のままここに来た場合は詳細画面に戻す
  if (optionError) redirect(`/events/${id}`);
  const checkoutOptionPayload = optionSelections.map((s) => ({ optionId: s.option_id, values: s.values }));

  if (existingBooking) redirect(`/events/${id}`);

  const remaining = event.capacity - (bookedCount ?? 0);
  if (remaining <= 0) redirect(`/events/${id}`);

  return (
    <main lang={lang} className="relative min-h-screen app-bg pb-24">
      <Header lang={lang} />

      <div className="max-w-md mx-auto px-4 py-8">
        <h1 className="font-outfit text-2xl font-semibold text-ink-700 mb-6 animate-fade-up animate-delay-100">{t("予約・お支払い", "Booking & payment")}</h1>

        <div className="bg-white -mx-4 sm:mx-0 p-5 mb-6 animate-fade-up animate-delay-200">
          <p className="font-outfit text-xs text-ink-300 mb-1">{t("予約するイベント", "Event")}</p>
          <p className="font-outfit font-semibold text-lg text-ink-700">{event.title}</p>
          <p className="font-dm text-sm text-ink-300 mt-1">
            {formatEventDate(lang, event.start_at)} {formatTime12(event.start_at)}
            {event.end_at && ` ${t("〜", "–")} ${formatTime12(event.end_at)}`}
          </p>
          <p className="font-dm text-sm text-ink-300">{event.location}</p>
          <div className="mt-4 pt-4 border-t border-base-200 flex justify-between items-center">
            <span className="font-dm text-ink-500">{t("お支払い金額", "Total")}</span>
            <span className="font-outfit text-2xl font-bold text-ink-700">
              ¥{event.price.toLocaleString()}
            </span>
          </div>
        </div>

        {optionSelections.length > 0 && (
          <div className="bg-white -mx-4 sm:mx-0 p-5 mb-6">
            <p className="font-outfit text-xs text-ink-300 mb-2">{t("選択内容", "Your choices")}</p>
            {optionSelections.map((s) => (
              <p key={s.option_id} className="font-dm text-sm text-ink-700">
                {s.label}{t("：", ": ")}{s.values.join(t("、", ", "))}
              </p>
            ))}
            <p className="font-dm text-xs text-ink-300 mt-2">
              {t("変更する場合は前の画面に戻って選び直してください。", "To change these, go back to the previous page.")}
            </p>
          </div>
        )}

        <div className="bg-base-100 border border-sage-200 p-4 mb-6 text-sm text-ink-700">
          <p className="font-outfit font-semibold mb-1">{t("キャンセルポリシー", "Cancellation policy")}</p>
          <ul className="font-dm space-y-0.5">
            <li>{t("・イベント当日までキャンセル可能です", "• You can cancel up to the day of the event")}</li>
            <li>{t("・2日前まで：全額返金", "• Up to 2 days before: full refund")}</li>
            <li>{t("・前日・当日：返金対象外（キャンセル料100%）。使ったポイントは払い戻し", "• The day before or the day of the event: no refund (100% cancellation fee). Points you used are returned")}</li>
            <li>{t("・悪天候等による中止：時期を問わず全額返金", "• If Hibi cancels the event (e.g. bad weather): full refund at any time")}</li>
          </ul>
        </div>

        <CheckoutForm
          lang={lang}
          event={event}
          userId={user.id}
          locationId={process.env.SQUARE_LOCATION_ID!}
          pointsBalance={profile?.points ?? 0}
          savedCard={
            profile?.card_last4
              ? {
                  brand: profile.card_brand,
                  last4: profile.card_last4,
                  expMonth: profile.card_exp_month,
                  expYear: profile.card_exp_year,
                }
              : null
          }
          optionSelections={checkoutOptionPayload}
        />
      </div>
      <BottomNav lang={lang} />
    </main>
  );
}
