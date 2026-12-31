"use client";

import { useState } from "react";

type Props = { value: string; onChange: (value: string) => void; inputClass: string; labelClass: string };
type Found = { address: string; lng: number; lat: number; onMap: boolean };

// 会場の住所。トップページの立体地図に出す位置を、保存の前に確かめられる
export default function AddressField({ value, onChange, inputClass, labelClass }: Props) {
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleChange(next: string) {
    onChange(next);
    setFound(null);
    setError(null);
  }

  async function handleCheck() {
    setLoading(true);
    setFound(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: value }),
      });
      const json = await res.json();
      if (res.ok) setFound(json);
      else setError(json.error ?? "場所を調べられませんでした");
    } catch {
      setError("場所を調べられませんでした");
    }
    setLoading(false);
  }

  return (
    <div>
      <label htmlFor="event-address" className={labelClass}>
        住所
      </label>
      <div className="flex gap-2">
        <input
          id="event-address"
          className={inputClass}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          maxLength={200}
          placeholder="任意（例：福岡市中央区大名1-5-5）"
        />
        <button
          type="button"
          onClick={handleCheck}
          disabled={loading || !value.trim()}
          className="shrink-0 border border-ink-300 text-ink-500 font-outfit text-xs font-medium px-4 rounded-full hover:bg-base-100 transition disabled:opacity-40"
        >
          {loading ? "確認中..." : "場所を確認"}
        </button>
      </div>
      <p className="font-dm text-xs text-ink-300 mt-1.5">
        トップページの地図に会場の位置を出すために使います。空欄なら、日時と開催場所だけを出します。
      </p>
      {error && <p className="font-dm text-xs text-red-600 mt-1.5">{error}</p>}
      {found && (
        <p className="font-dm text-xs text-ink-500 mt-1.5" role="status">
          見つかった場所：{found.address}（
          <a
            href={`https://maps.gsi.go.jp/#18/${found.lat}/${found.lng}/&ls=std&disp=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            地図で見る
          </a>
          ）
          {!found.onMap && (
            <span className="block text-red-600">
              トップページの立体地図の範囲（西新〜高砂）の外のため、地図には位置を出さず、日時と開催場所だけを出します。
            </span>
          )}
        </p>
      )}
    </div>
  );
}
