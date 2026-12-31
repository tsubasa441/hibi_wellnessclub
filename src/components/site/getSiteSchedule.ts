import { createClient } from "@/lib/supabase/server";
import { getJstMonthBounds, getYearMonthJst } from "@/lib/date";
import { getSchedule, type EventRow, type Schedule } from "@/lib/siteEvents";

export async function getSiteSchedule(): Promise<Schedule> {
  const now = new Date();
  const { data } = await createClient()
    .from("events")
    .select("id, title, start_at, end_at, location, map_lng, map_lat")
    .eq("status", "published")
    .gte("start_at", getJstMonthBounds(getYearMonthJst(now)).start)
    .order("start_at", { ascending: true });
  return getSchedule((data ?? []) as EventRow[], now);
}
