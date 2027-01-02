import type { Lang } from "@/lib/lang";

// ログイン後の画面で出るエラー文の英訳。文言は API・検証ロジック側が日本語で返すため、表示するときに訳す。
// 元の文言を変えたらここも直す（訳の漏れは appMessages.test.ts が検出する）
const DECLINED = "Your card was declined. Please try another card or contact your card issuer.";
const TOO_MANY = "Too many requests. Please wait a while and try again.";
const LINK_EXPIRED = "Your password could not be updated. Please log in again and retry.";

const EN: Record<string, string> = {
  // 共通
  "ログインが必要です": "Please log in.",
  "リクエストが多すぎます。しばらくしてから再度お試しください。": TOO_MANY,
  "リクエストが多すぎます。しばらくしてから、もう一度お試しください。": TOO_MANY,
  "未入力項目があります": "Please fill in all fields.",
  "パラメータが不足しています": "Some information is missing. Please try again.",
  "現在のパスワードが正しくありません": "Your current password is incorrect.",

  // 名前（ニックネーム）
  "ニックネームを入力してください": "Please enter a name.",
  "ニックネームは20文字以内で入力してください": "Please use 20 characters or fewer.",
  "ニックネームは漢字・ひらがな・カタカナ・英数字で入力してください（記号・絵文字は使えません）":
    "Please use letters, numbers or Japanese characters only (no symbols or emoji).",
  "ニックネームの変更に失敗しました": "Your name could not be changed. Please try again.",

  // メールアドレス
  "メールアドレスの形式が正しくありません": "Please enter a valid email address.",
  "現在のメールアドレスと同じです": "This is already your current email address.",
  "メールアドレスの変更を受け付けられませんでした": "We could not process your email change. Please try again.",
  "メールアドレスの変更を受け付けられませんでした。時間をおいて、もう一度お試しください。":
    "We could not process your email change. Please try again later.",

  // パスワード
  "新しいパスワードが一致しません": "The new passwords do not match.",
  "パスワードは15文字以内で入力してください": "Your password must be 15 characters or fewer.",
  "パスワードを正しく設定してください":
    "Your password must be 8–15 characters and include an uppercase letter, a lowercase letter, a number and a symbol.",
  "パスワードの変更に失敗しました。時間をおいて、もう一度お試しください。": "Your password could not be changed. Please try again later.",
  "パスワードの更新に失敗しました。時間をおいて、もう一度お試しください。": "Your password could not be changed. Please try again later.",
  "パスワードの更新に失敗しました。リンクの有効期限が切れている可能性があります。もう一度、パスワード再設定をお試しください。": LINK_EXPIRED,
  "現在のパスワードと同じです。別のパスワードを入力してください。現在のパスワードを思い出した場合は、ログイン画面からログインできます。":
    "This is the same as your current password. Please enter a different one.",
  "このパスワードは過去に流出した可能性があるため使用できません。別のパスワードを入力してください。":
    "This password may have appeared in a past data leak and cannot be used. Please enter a different one.",
  "このパスワードは安全性が低いため使用できません。別のパスワードを入力してください。":
    "This password is not strong enough. Please enter a different one.",

  // カード
  "カードの保存に失敗しました": "Your card could not be saved. Please try again.",
  "カードの登録に失敗しました。時間をおいて再度お試しください。": "Your card could not be saved. Please try again later.",
  "登録されたカードがありません": "No card is saved.",
  "Square SDK の読み込みに失敗しました": "The card form could not be loaded. Please try again.",
  "カードフォームの初期化に失敗しました": "The card form could not be loaded. Please try again.",
  "カードフォームが準備できていません": "The card form is not ready yet. Please wait a moment and try again.",
  "カード情報を確認できませんでした。入力内容をご確認のうえ、もう一度お試しください。":
    "We could not verify your card. Please check the details and try again.",
  "カードがご利用いただけませんでした。別のカードをお試しいただくか、カード会社にお問い合わせください。": DECLINED,
  "セキュリティコードが正しくありません。カード情報をご確認ください。": "The security code is incorrect. Please check your card details.",
  "有効期限が正しくないか、カードの有効期限が切れています。": "The expiry date is incorrect or the card has expired.",
  "ご利用可能額が不足しているため、カードがご利用いただけませんでした。": "Your card was declined due to insufficient funds.",
  "ご利用限度額を超えているため、カードがご利用いただけませんでした。": "Your card was declined because it is over its limit.",
  "このカードはご利用いただけません。別のカードをお試しください。": "This card is not accepted. Please try another card.",

  // 予約・お支払い
  "既に予約済みです": "You have already booked this event.",
  "満席です": "This event is fully booked.",
  "イベントが見つかりません": "Event not found.",
  "イベントIDが必要です": "Some information is missing. Please try again.",
  "ポイント残高が不足しています": "You do not have enough points.",
  "必須の選択項目を選んでください": "Please choose an option for all required items.",
  "予約の作成に失敗しました": "Your booking could not be completed. Please try again.",
  "予約に失敗しました。もう一度お試しください。": "Your booking could not be completed. Please try again.",
  "決済に失敗しました": "The payment could not be completed. Please try again.",
  "決済を完了できませんでした。時間をおいて再度お試しください。": "The payment could not be completed. Please try again later.",
  "保存されたカードがありません": "No card is saved.",
  "予約の作成に失敗し、返金処理にも失敗しました。サポートまでお問い合わせください。":
    "Your booking could not be completed and the refund also failed. Please contact us.",
  "予約の作成に失敗したため、決済を取り消しました": "Your booking could not be completed, so the payment was cancelled.",
  "PayPay決済の開始に失敗しました": "The PayPay payment could not be started. Please try again.",
  "PayPay決済URLの取得に失敗しました": "The PayPay payment could not be started. Please try again.",

  // キャンセル
  "予約が見つかりません": "Booking not found.",
  "権限がありません": "You do not have permission to do this.",
  "既にキャンセル済みです": "This booking has already been cancelled.",
  "イベント情報が取得できません": "The event details could not be loaded. Please try again.",
  "イベントは既に終了しているためキャンセルできません": "This event has already ended, so the booking cannot be cancelled.",
  "キャンセルに失敗しました": "Your booking could not be cancelled. Please try again.",
  "予約はキャンセルされましたが、返金処理に失敗しました。サポートまでお問い合わせください。":
    "Your booking was cancelled, but the refund failed. Please contact us.",
  "予約はキャンセルされましたが、PayPay の決済情報を取得できませんでした。サポートまでお問い合わせください。":
    "Your booking was cancelled, but the refund failed. Please contact us.",
  "予約はキャンセルされましたが、PayPay 返金に失敗しました。サポートまでお問い合わせください。":
    "Your booking was cancelled, but the refund failed. Please contact us.",

  // キャンセル待ち
  "開始済みのイベントには登録できません": "This event has already started.",
  "空きがあるため、そのまま予約できます": "Spots are available, so you can book now.",
  "キャンセル待ちの登録に失敗しました": "You could not be added to the waitlist. Please try again.",
  "キャンセル待ちの取り消しに失敗しました": "You could not be removed from the waitlist. Please try again.",
  "処理に失敗しました": "Something went wrong. Please try again.",

  // チェックイン
  "この予約はチェックインできません": "You cannot check in with this booking.",
  "チェックインに失敗しました": "Check-in failed. Please try again.",

  // お問い合わせ
  "メッセージを入力してください": "Please enter a message.",
  "送信に失敗しました": "Your message could not be sent. Please try again.",
  "送信に失敗しました。時間をおいて、もう一度お試しください。": "Your message could not be sent. Please try again later.",

  // 退会
  "退会に失敗しました": "Your account could not be deleted. Please try again.",
  "管理者アカウントはこの画面から削除できません。運営にご連絡ください。":
    "Admin accounts cannot be deleted from this page. Please contact Hibi.",
  "これからのイベントの予約があります。予約済みの画面で予約をキャンセルしてから、退会してください。":
    "You have upcoming bookings. Please cancel them under “My bookings” before deleting your account.",
  "アカウントの削除に失敗しました。時間をおいて、もう一度お試しください。": "Your account could not be deleted. Please try again later.",
};

// 数や項目名が入る文言
const PATTERNS: [RegExp, (...groups: string[]) => string][] = [
  [/^チェックインは開始(\d+)分前から受け付けます$/, (n) => `Check-in opens ${n} minutes before the start.`],
  [/^チェックインの受付は終了しました（開始(\d+)分後まで）$/, (n) => `Check-in has closed. It is open until ${n} minutes after the start.`],
  [/^メッセージは(\d+)文字以内で入力してください$/, (n) => `Please use ${n} characters or fewer.`],
  [/^「(.+)」の選択内容が正しくありません$/, (label) => `The selection for “${label}” is not valid.`],
  [/^「(.+)」を選択してください$/, (label) => `Please choose an option for “${label}”.`],
  [/^「(.+)」は1つだけ選択できます$/, (label) => `You can choose only one option for “${label}”.`],
];

function toEnglish(message: string): string | null {
  if (EN[message]) return EN[message];
  for (const [pattern, build] of PATTERNS) {
    const match = message.match(pattern);
    if (match) return build(...match.slice(1));
  }
  return null;
}

const EN_FALLBACK = "Something went wrong. Please try again later.";

export function hasTranslation(message: string): boolean {
  return toEnglish(message) !== null;
}

export function translateMessage(lang: Lang, message: string): string {
  if (lang === "ja") return message;
  return toEnglish(message) ?? EN_FALLBACK;
}
