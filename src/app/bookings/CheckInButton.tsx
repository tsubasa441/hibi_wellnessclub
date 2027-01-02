"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { translateMessage } from "@/lib/appMessages";
import { pickText, type Lang } from "@/lib/lang";
import { CHECKIN_OPENS_BEFORE_MINUTES, getCheckinWindow } from "@/lib/checkinWindow";

export default function CheckInButton({
  lang,
  bookingId,
  startAt,
  checkedInAt,
  size = "md",
}: {
  lang: Lang;
  bookingId: string;
  startAt: string;
  // 受付時間は開始時刻だけで決まる（開始30分前〜開始15分後）。呼び出し側の互換のため残している
  endAt?: string | null;
  checkedInAt: string | null;
  // "lg" はチェックイン画面（/checkin）用の横幅いっぱいの大きなボタン
  size?: "md" | "lg";
}) {
  const t = pickText(lang);
  const lg = size === "lg";
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  if (checkedInAt) {
    return (
      <div className={`flex items-center gap-1.5 text-sage-600 ${lg ? "justify-center py-4" : ""}`}>
        <svg width={lg ? 22 : 16} height={lg ? 22 : 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        <span className={`font-outfit font-medium ${lg ? "text-base" : "text-xs"}`}>{t("チェックイン済み", "Checked in")}</span>
      </div>
    );
  }

  const { opensAt, closesAt } = getCheckinWindow(startAt);
  const beforeStart = now < opensAt;
  const afterEnd = now > closesAt;
  const active = !beforeStart && !afterEnd;

  async function handleCheckIn() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}/checkin`, { method: "POST" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "チェックインに失敗しました");
      setLoading(false);
      return;
    }
    router.refresh();
  }

  return (
    <div className={lg ? "space-y-2 text-center" : "space-y-1.5"}>
      {error && (
        <p className="font-dm text-xs text-red-500">{translateMessage(lang, error)}</p>
      )}
      <button
        onClick={handleCheckIn}
        disabled={!active || loading}
        className={`font-outfit font-medium rounded-full ${lg ? "w-full text-base py-4" : "text-xs px-5 py-2"} ${
          active
            ? "text-white bg-sage-500 hover:bg-sage-600 transition disabled:opacity-60"
            : "text-ink-300 bg-base-200 cursor-not-allowed"
        }`}
      >
        {loading ? t("処理中...", "Processing...") : afterEnd ? t("受付終了", "Check-in closed") : t("チェックイン", "Check in")}
      </button>
      {beforeStart && (
        <p className="font-dm text-xs text-ink-300">{t(`開始${CHECKIN_OPENS_BEFORE_MINUTES}分前からチェックインできます`, `Check-in opens ${CHECKIN_OPENS_BEFORE_MINUTES} minutes before the start`)}</p>
      )}
    </div>
  );
}
