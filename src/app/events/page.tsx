export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import AppFooter from "@/components/AppFooter";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import EventCard from "@/components/EventCard";
import { loadFailedText } from "@/components/LoadFailed";
import ReserveTabs from "@/components/ReserveTabs";

export default async function EventsPage() {
  const supabase = createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);
  const now = new Date().toISOString();
  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .gt("start_at", now)
    .order("start_at", { ascending: true });

  return (
    <main lang={lang} className="relative min-h-screen app-bg flex flex-col">
      <Header lang={lang} />

      <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6">
          <ReserveTabs lang={lang} active="events" />
        </div>

        {events && events.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-up animate-delay-200">
            {events.map((event) => (
              <EventCard key={event.id} lang={lang} event={event} href={`/events/${event.id}`} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-ink-300">
            <p className="font-noto">{error ? loadFailedText(lang) : t("現在開催予定のイベントはありません", "There are no upcoming events right now.")}</p>
          </div>
        )}
      </div>
      <AppFooter lang={lang} />
      <BottomNav lang={lang} />
    </main>
  );
}
