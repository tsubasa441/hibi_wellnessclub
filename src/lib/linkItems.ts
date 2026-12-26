export const MAX_LINK_TITLE_LENGTH = 50;
const MAX_LINK_URL_LENGTH = 2000;

export type LinkItem = {
  id: string;
  title: string;
  url: string;
  event_date: string | null;
  is_visible: boolean;
};

export type LinkItemInput = {
  title?: unknown;
  url?: unknown;
  eventDate?: unknown;
  isVisible?: unknown;
};

type LinkItemValues = Omit<LinkItem, "id">;

type ValidationResult = { ok: true; values: LinkItemValues } | { ok: false; error: string };

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

function validateUrl(value: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return "URLを正しく入力してください";
  }
  if (parsed.protocol !== "https:") return "URLは https:// で始まるものを入力してください";
  if (parsed.href.length > MAX_LINK_URL_LENGTH) return "URLが長すぎます";
  // 編集画面の URL を貼ると、お客さんはフォームを開けない
  if (parsed.hostname === "docs.google.com" && /^\/forms\/.*\/edit\/?$/.test(parsed.pathname)) {
    return "これはフォームの編集用URLです。Googleフォームの「送信」または「公開済み」から、回答用のリンクをコピーしてください";
  }
  return null;
}

// today は JST の「YYYY-MM-DD」。過ぎた開催日は、保存してもすぐ消えるため受け付けない
export function validateLinkItem(input: LinkItemInput | null, today: string): ValidationResult {
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title) return { ok: false, error: "タイトルを入力してください" };
  if ([...title].length > MAX_LINK_TITLE_LENGTH) {
    return { ok: false, error: `タイトルは${MAX_LINK_TITLE_LENGTH}文字以内で入力してください` };
  }

  const url = typeof input?.url === "string" ? input.url.trim() : "";
  if (!url) return { ok: false, error: "URLを入力してください" };
  const urlError = validateUrl(url);
  if (urlError) return { ok: false, error: urlError };

  const eventDate = input?.eventDate || null;
  if (eventDate !== null) {
    if (typeof eventDate !== "string" || !isRealDate(eventDate)) {
      return { ok: false, error: "開催日を正しく入力してください" };
    }
    if (eventDate < today) return { ok: false, error: "開催日には今日以降の日付を入力してください" };
  }

  return {
    ok: true,
    values: { title, url: new URL(url).href, event_date: eventDate, is_visible: input?.isVisible !== false },
  };
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// 「YYYY-MM-DD」→「1/18(日)」
export function formatLinkDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${m}/${d}(${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
}
