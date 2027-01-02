import AppFooter from "@/components/AppFooter";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import { pickText, type Lang } from "@/lib/lang";

export function loadFailedText(lang: Lang): string {
  return pickText(lang)(
    "読み込めませんでした。時間をおいて、もう一度開いてください。続くときは、マイページからログアウトして、ログインし直してください。",
    "We could not load this page. Please try again in a little while. If it keeps happening, log out from My page and log in again."
  );
}

// 会員情報を読めなかったときの画面。0ポイントなどの正しくない値を本人の情報のように見せないため
export default function LoadFailed({ lang }: { lang: Lang }) {
  return (
    <main lang={lang} className="relative min-h-screen app-bg flex flex-col">
      <Header lang={lang} />
      <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <p role="alert" className="bg-white -mx-4 sm:mx-0 px-4 py-10 sm:px-5 text-center font-dm text-sm text-ink-500">
          {loadFailedText(lang)}
        </p>
      </div>
      <AppFooter lang={lang} />
      <BottomNav lang={lang} />
    </main>
  );
}
