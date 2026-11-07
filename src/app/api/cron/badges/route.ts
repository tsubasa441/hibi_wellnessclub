import { NextRequest, NextResponse } from "next/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/service";
import { checkEventBadges } from "@/lib/badges";
import { awardBadgeCountPoints } from "@/lib/points";
import { getJstDayBounds, getJstParts, getYesterdayJst } from "@/lib/date";

// Vercel Cron から毎日 AM 2:00 (JST) に呼ばれる
// Authorization: Bearer $CRON_SECRET で保護
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const now = new Date();

  // 月初のボーナスより先に判定する（前月末のイベントのバッジをボーナスの数に含めるため）
  const processed = await checkYesterdayEventBadges(supabase, now);

  // ---- 月初（JST 1日）: 前月バッジ数ボーナス付与 ----
  if (getJstParts(now).day === 1) {
    const prevYearMonth = getYesterdayJst(now).slice(0, 7);

    const { data: badgeUsers } = await supabase
      .from("user_badges")
      .select("user_id")
      .eq("period", prevYearMonth);

    const uniqueUserIds = [...new Set((badgeUsers ?? []).map((r: { user_id: string }) => r.user_id))];

    await Promise.all(
      uniqueUserIds.map((userId) => awardBadgeCountPoints(supabase, userId, prevYearMonth))
    );
  }

  return NextResponse.json({ processed });
}

// ---- 毎日: 前日（JST）開催イベントのバッジチェック ----
async function checkYesterdayEventBadges(supabase: SupabaseClient, now: Date): Promise<number> {
  const yesterday = getYesterdayJst(now);
  const { start, end } = getJstDayBounds(yesterday);

  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select("id")
    .gte("start_at", start)
    .lte("start_at", end);

  if (eventsError || !events || events.length === 0) return 0;

  const eventIds = events.map((e: { id: string }) => e.id);

  const { data: bookings } = await supabase
    .from("bookings")
    .select("user_id")
    .in("event_id", eventIds)
    .eq("status", "confirmed");

  if (!bookings || bookings.length === 0) return 0;

  // 退会したユーザーの予約は user_id が null で残る（035）ため除く
  const userIds = [...new Set(bookings.map((b: { user_id: string | null }) => b.user_id))].filter(
    (id): id is string => Boolean(id)
  );

  const yearMonth = yesterday.slice(0, 7);
  await Promise.all(userIds.map((userId) => checkEventBadges(supabase, userId, yearMonth)));

  return userIds.length;
}
