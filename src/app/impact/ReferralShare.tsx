"use client";

import { useState } from "react";
import { pickText, type Lang } from "@/lib/lang";

type Props = {
  referralUrl: string;
  code: string;
  lang: Lang;
};

export default function ReferralShare({ referralUrl, code, lang }: Props) {
  const t = pickText(lang);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ title: t("Hibi に参加しよう", "Join me at Hibi"), url: referralUrl });
    } else {
      handleCopy();
    }
  }

  return (
    <div className="space-y-1.5">
      <button
        onClick={handleShare}
        className="w-full font-outfit font-semibold text-xs bg-ink-500 text-white rounded-md py-2 hover:bg-base-200 hover:text-ink-700 transition"
      >
        {t("紹介リンクをシェア", "Share your invite link")}
      </button>
      <button
        onClick={handleCopy}
        className="w-full font-outfit text-xs text-ink-500 border border-ink-500 rounded-md py-2 hover:bg-base-100 transition"
      >
        {copied ? t("コピーしました", "Copied") : t("リンクをコピー", "Copy link")}
      </button>
    </div>
  );
}
