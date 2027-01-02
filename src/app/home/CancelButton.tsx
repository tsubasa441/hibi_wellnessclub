"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Toast from "@/components/Toast";
import { translateMessage } from "@/lib/appMessages";
import { pickText, type Lang } from "@/lib/lang";

type Props = {
  bookingId: string;
  refundable: boolean;
  lang: Lang;
};

export default function CancelButton({ bookingId, refundable, lang }: Props) {
  const t = pickText(lang);
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);

  async function handleCancel() {
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: "POST",
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "キャンセルに失敗しました");
      setLoading(false);
      setConfirming(false);
      return;
    }

    setCancelled(true);
    setTimeout(() => router.refresh(), 2000);
  }

  if (cancelled) {
    return <Toast message={t("ご予約をキャンセルしました。", "Your booking has been cancelled.")} />;
  }

  if (error) {
    return <p className="font-dm text-xs text-red-500">{translateMessage(lang, error)}</p>;
  }

  if (confirming) {
    return (
      <div className="space-y-2">
        {!refundable && (
          <p className="font-dm text-xs text-ink-500">
            {t("イベント2日前を過ぎているため、返金はされません。", "It is less than 2 days before the event, so the fee will not be refunded.")}
          </p>
        )}
        <div className="flex items-center gap-3">
          <p className="font-dm text-xs text-ink-500">{t("本当にキャンセルしますか？", "Cancel this booking?")}</p>
          <button
            onClick={handleCancel}
            disabled={loading}
            className="font-outfit text-xs font-medium text-white bg-ink-600 px-3 py-1 rounded-full disabled:opacity-60 transition hover:bg-ink-700"
          >
            {loading ? t("処理中...", "Processing...") : t("はい", "Yes")}
          </button>
          <button
            onClick={() => setConfirming(false)}
            disabled={loading}
            className="font-outfit text-xs font-medium text-ink-500 border border-base-200 px-3 py-1 rounded-full disabled:opacity-60 transition hover:bg-base-100"
          >
            {t("戻る", "Back")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setConfirming(true)}
        className="font-outfit text-xs font-medium text-ink-300 hover:text-ink-600 transition"
      >
        {t("キャンセルする", "Cancel booking")}
      </button>
      {!refundable && (
        <span className="font-dm text-xs text-ink-300">{t("（返金なし）", "(no refund)")}</span>
      )}
    </div>
  );
}
