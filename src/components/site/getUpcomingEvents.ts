import { createClient } from "@/lib/supabase/server";
import { getTodayJst } from "@/lib/date";
import { mergeEvents, type SiteEvent, type SiteLink } from "@/lib/siteEvents";

export async function getUpcomingEvents(): Promise<SiteEvent[]> {
  const supabase = createClient();
  // 管理者は RLS で全件読めるため、表示の条件はここでも絞る
  const { data } = await supabase
    .from("link_items")
    .select("id, title, url, event_date")
    .eq("is_visible", true)
    .or(`event_date.is.null,event_date.gte.${getTodayJst()}`)
    .order("event_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  return mergeEvents((data ?? []) as SiteLink[]);
}
