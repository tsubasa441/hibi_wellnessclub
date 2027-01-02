import { redirect } from "next/navigation";
import AppFooter from "@/components/AppFooter";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import { FAQ } from "./faqContent";

// ログイン後のフッター（AppFooter）から開く。2027-01-02、依頼者の指定で、ほかのログイン後の画面と同じくログイン必須にした
export default async function FaqPage() {
  const user = await getSessionUser(createClient());
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  return (
    <main lang={lang} className="relative min-h-screen app-bg flex flex-col">
      <Header lang={lang} />

      <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="font-zenkaku text-lg font-bold text-ink-700 tracking-wide mb-5">{t("よくあるご質問", "FAQ")}</h1>

        <div className="space-y-6">
          {FAQ[lang].map((group) => (
            <section key={group.category}>
              <h2 className="font-zenkaku text-sm text-ink-500 tracking-wide mb-2 px-1">{group.category}</h2>
              <div className="bg-white -mx-4 sm:mx-0 divide-y divide-base-200">
                {group.items.map((item) => (
                  <details key={item.q} className="group">
                    <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer select-none flex items-start justify-between gap-3 px-5 py-4 hover:bg-base-50 transition">
                      <span className="font-zenkaku text-sm text-ink-700 leading-relaxed">{item.q}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 mt-0.5 text-ink-300 transition-transform group-open:rotate-180">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </summary>
                    <p className="px-5 pb-4 font-dm text-sm text-ink-500 leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <AppFooter lang={lang} />
      <BottomNav lang={lang} />
    </main>
  );
}
