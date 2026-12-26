"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatLinkDate, MAX_LINK_TITLE_LENGTH, type LinkItem } from "@/lib/linkItems";

const inputClass = "w-full bg-base-50 border border-base-200 text-ink-700 placeholder-ink-200 font-dm text-sm px-4 py-2.5 rounded-xl focus:outline-none focus:border-ink-300 transition";
const labelClass = "font-outfit text-xs text-sage-500 font-medium tracking-widest mb-1.5 block";
const cardClass = "bg-white rounded-2xl p-5 shadow-[0_1px_4px_rgba(44,53,49,0.08)]";

async function request(url: string, method: string, body?: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method,
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    if (res.ok) return null;
    const json = await res.json().catch(() => null);
    return json?.error ?? "保存に失敗しました";
  } catch {
    return "通信に失敗しました。時間をおいて再度お試しください";
  }
}

function LinkForm({ link, today, onDone }: { link?: LinkItem; today: string; onDone?: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(link?.title ?? "");
  const [url, setUrl] = useState(link?.url ?? "");
  const [eventDate, setEventDate] = useState(link?.event_date ?? "");
  const [isVisible, setIsVisible] = useState(link?.is_visible ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const idPrefix = link?.id ?? "new";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const message = await request(
      link ? `/api/admin/links/${link.id}` : "/api/admin/links",
      link ? "PATCH" : "POST",
      { title, url, eventDate, isVisible }
    );
    setSaving(false);
    if (message) {
      setError(message);
      return;
    }
    if (!link) {
      setTitle("");
      setUrl("");
      setEventDate("");
      setIsVisible(true);
    }
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${idPrefix}-title`} className={labelClass}>タイトル</label>
        <input
          id={`${idPrefix}-title`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_LINK_TITLE_LENGTH}
          required
          placeholder="例：朝ヨガ＠代々木公園"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-url`} className={labelClass}>GoogleフォームなどのURL</label>
        <input
          id={`${idPrefix}-url`}
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          placeholder="https://forms.gle/..."
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-date`} className={labelClass}>開催日（空欄なら、ずっと表示）</label>
        <input
          id={`${idPrefix}-date`}
          type="date"
          value={eventDate}
          min={today}
          onChange={(e) => setEventDate(e.target.value)}
          className={inputClass}
        />
      </div>
      <label className="flex items-center gap-2 font-dm text-sm text-ink-500">
        <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
        公開ページに表示する
      </label>
      {error && <p role="alert" className="font-dm text-sm text-ink-700 bg-base-100 rounded-lg px-4 py-3">{error}</p>}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="bg-sage-500 text-white font-outfit text-sm font-medium px-6 py-2.5 rounded-full hover:bg-sage-600 transition disabled:opacity-50"
        >
          {saving ? "保存中..." : link ? "保存する" : "追加する"}
        </button>
        {link && (
          <button type="button" onClick={onDone} className="font-outfit text-xs text-ink-400 hover:text-ink-700 transition">
            やめる
          </button>
        )}
      </div>
    </form>
  );
}

function LinkRow({ link, today }: { link: LinkItem; today: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!window.confirm(`「${link.title}」を削除しますか？`)) return;
    setError(null);
    setDeleting(true);
    const message = await request(`/api/admin/links/${link.id}`, "DELETE");
    setDeleting(false);
    if (message) setError(message);
    else router.refresh();
  }

  if (editing) {
    return (
      <li className={cardClass}>
        <LinkForm link={link} today={today} onDone={() => setEditing(false)} />
      </li>
    );
  }

  const expired = link.event_date !== null && link.event_date < today;
  const shown = link.is_visible && !expired;

  return (
    <li className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`inline-flex text-xs font-outfit font-medium px-3 py-1 rounded-full ${shown ? "bg-sage-100 text-sage-600" : "bg-base-200 text-ink-500"}`}>
              {expired ? "終了" : shown ? "表示中" : "非表示"}
            </span>
            <span className="font-outfit text-xs text-ink-400">
              {link.event_date ? `${formatLinkDate(link.event_date)} 開催` : "期限なし"}
            </span>
          </div>
          <h2 className="font-outfit font-semibold text-ink-700 break-words">{link.title}</h2>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block font-dm text-xs text-ink-400 hover:text-ink-700 transition mt-1 truncate"
          >
            {link.url}
          </a>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <button type="button" onClick={() => setEditing(true)} className="font-outfit text-xs text-sage-500 hover:text-sage-600 transition">
            編集
          </button>
          <button type="button" onClick={handleDelete} disabled={deleting} className="font-outfit text-xs text-ink-400 hover:text-ink-700 transition disabled:opacity-50">
            {deleting ? "削除中..." : "削除"}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="font-dm text-sm text-ink-700 mt-3">{error}</p>}
    </li>
  );
}

export default function LinkManager({ links, today }: { links: LinkItem[]; today: string }) {
  return (
    <div className="space-y-8">
      <section className={cardClass}>
        <h2 className="font-outfit font-semibold text-ink-700 mb-4">リンクを追加</h2>
        <LinkForm today={today} />
      </section>

      {links.length > 0 ? (
        <ul className="space-y-3">
          {links.map((link) => (
            <LinkRow key={link.id} link={link} today={today} />
          ))}
        </ul>
      ) : (
        <p className="text-center py-10 font-dm text-sm text-ink-300">リンクがありません</p>
      )}
    </div>
  );
}
