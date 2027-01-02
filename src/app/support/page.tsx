import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getSessionUser } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import SupportChat from "@/components/SupportChat";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import type { SupportMessage } from "@/lib/support";

// お問い合わせ（運営とのチャット）。マイページの「お問い合わせ」から開く
export default async function SupportPage() {
  const supabase = createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const lang = await getLang();
  const t = pickText(lang);

  const { data } = await supabase
    .from("support_messages")
    .select("id, sender, body, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  // 開いた時点で運営からの返信を既読にする（下ナビ・マイページの未読の印が消える）
  await createServiceClient()
    .from("support_messages")
    .update({ read_by_user_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("sender", "admin")
    .is("read_by_user_at", null);

  return (
    <main lang={lang} className="relative min-h-screen app-bg pb-28">
      <Header lang={lang} />

      <div className="max-w-2xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex items-center gap-3 mb-1">
          <Link href="/mypage" aria-label={t("マイページへ戻る", "Back to My page")} className="text-ink-300 hover:text-ink-600 transition">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          <h1 className="font-outfit text-lg font-semibold text-ink-700">{t("お問い合わせ", "Contact us")}</h1>
        </div>
        <p className="font-dm text-xs text-ink-300 mb-5">
          {t("Hibi 運営にメッセージを送れます。返信が届くと、メールでお知らせします。", "Send a message to the Hibi team. We will email you when we reply.")}
        </p>

        <SupportChat
          lang={lang}
          messages={(data ?? []) as SupportMessage[]}
          postUrl="/api/support/messages"
          viewer="user"
          emptyText={t("ご質問・ご要望など、お気軽にお送りください。\n運営より順次ご返信します。", "Feel free to send us any questions or requests.\nWe will reply as soon as we can.")}
          placeholder={t("メッセージを入力", "Write a message")}
        />
      </div>

      <BottomNav lang={lang} />
    </main>
  );
}
