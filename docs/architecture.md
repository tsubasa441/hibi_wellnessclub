# Hibi アーキテクチャ設計

---

## システム構成

```
ブラウザ
  └── Next.js 16（App Router）/ Vercel
        ├── Server Components（データ取得・ページ描画）
        ├── Client Components（インタラクション）
        └── API Routes（決済処理）
              └── Supabase（PostgreSQL + Auth + Storage）
```

---

## 技術スタック

| レイヤー | 技術 | バージョン |
|---------|------|----------|
| フレームワーク | Next.js（App Router） | 16 |
| 言語 | TypeScript | 5 |
| スタイリング | Tailwind CSS | v4 |
| データベース | Supabase（PostgreSQL） | - |
| 認証 | Supabase Auth | - |
| 決済 | Square API / PayPay API | - |
| ホスティング | Vercel | - |
| フォント | Outfit / Cormorant Garamond / DM Sans | Google Fonts |
| エラー監視 | Sentry（`@sentry/nextjs`） | - |

Next.js 16 に関する実装上の注意（2026-09-21 に 14 から更新）：
- **非同期のリクエスト API**: ページの `params`・`searchParams` は `Promise`。`const { id } = await params;` のように受け取る。Route Handler の第2引数 `{ params }` も同様。テストでは `{ params: Promise.resolve({ id: "..." }) }` を渡す
- **`cookies()` も非同期**: `src/lib/supabase/server.ts` の `createClient()` は、呼び出し側（多数）を async にしないよう同期のまま残し、Cookie の読み書き（`getAll`/`setAll`）の時点で `await cookies()` する
- **ビルド・開発サーバーは webpack**: Next.js 16 の既定は Turbopack だが、Sentry（`withSentryConfig` の `webpack` オプション）との相性と移行リスクを避けるため、`npm run dev`・`npm run build` は `--webpack` を付けている
- **ESLint**: `next lint` は廃止。ESLint 9 のフラットコンフィグ（`eslint.config.mjs`）を使い、`npm run lint` は `eslint .` を実行する。`react-hooks/set-state-in-effect`・`react-hooks/purity` は、意図的な既存実装（BUG-6 対応、Server Component の `Date.now()`）の該当行のみ理由付きで無効化している
- **Node.js**: 20.9 以上が必要（Vercel のプロジェクト設定の Node.js Version で確認する）
- **`package.json` の `overrides`**: PayPay SDK の内部依存（`jsonwebtoken`・`uuid`）の脆弱性警告を、SDK が使わない機能に限った問題であることを確認した上で、新しい版に固定して解消している（SDK のリクエスト組み立てが動くことも確認済み）

セキュリティ関連の実装方針：
- **レート制限**: `src/lib/rateLimit.ts` の `checkRateLimit()` が Supabase の `check_rate_limit` RPC（`rate_limits`テーブル、service_role専用）を使い、決済・サインアップ・チェックイン・キャンセル・アカウント削除等の主要APIをユーザーID（未認証のconvert-nameのみIPアドレス）単位で制限する
- **セキュリティヘッダー / CSP**: `next.config.mjs` の `headers()` で全ルートに `X-Frame-Options`・`X-Content-Type-Options`・`Referrer-Policy`・`Permissions-Policy`・`Strict-Transport-Security` を付与。`Content-Security-Policy` はまず `Content-Security-Policy-Report-Only` として段階導入し、Square決済iframe等を壊さないことを確認してから本適用に切り替える運用（環境変数 `CSP_REPORT_ONLY=false` で本適用。`NEXT_PUBLIC_SENTRY_DSN` 設定時は CSP 違反レポートを Sentry に送信）。Sentry の疎通確認は `GET /api/debug/sentry?token=<CRON_SECRET>`（`docs/deployment.md` 参照）
- **エラー監視**: `@sentry/nextjs` を導入（`sentry.server.config.ts`・`sentry.edge.config.ts`・`src/instrumentation.ts`・`src/instrumentation-client.ts`・`src/app/global-error.tsx`）。`SENTRY_DSN`・`NEXT_PUBLIC_SENTRY_DSN` が未設定の場合はSDKが何もしない安全なno-op状態になる
- **アカウント削除**: マイページ（`/mypage`）の「退会」→ `POST /api/account/delete`。`auth.users` を削除して関連データも消し、予約（支払いの記録）だけを `user_id` null で残す（@docs/authdesign.md参照）
- **データの保持**: イベントの削除・退会で予約は消えず、`035` のスナップショット列（イベント名・日時・種別）で参加回数・ポイント・バッジを判定する。毎日の `/api/cron/cleanup` が30日やり取りのないお問い合わせと古い `rate_limits` を削除する

---

## ディレクトリ構成

```
src/
├── app/
│   ├── layout.tsx              # ルートレイアウト・フォント設定
│   ├── globals.css             # カラー変数・グローバルスタイル・.app-bg
│   ├── not-found.tsx           # 日本語の404ページ（AuthShell の外枠・トップへ戻るボタン）
│   ├── icon.png                # favicon（ロゴの H を白、背景 ink-700。512px）
│   ├── apple-icon.png          # ホーム画面に追加したときのアイコン（180px）
│   ├── opengraph-image.jpg     # リンクを共有したときの画像（1200×630。トップの写真・ロゴ・コピー）
│   ├── page.tsx                # トップページ（/）。Hibi の HP（2026-12-30 にリンク集から置き換え）
│   ├── community/              # Community（/community。2026-12-30 に 12/26 までのトップの形に戻した）
│   ├── shop/page.tsx           # Shop（/shop。準備中）
│   ├── HeroBackground.tsx      # /community の背景の写真/動画クロスフェード切替（Client Component）
│   ├── AccountDeletedToast.tsx # 退会直後のトップに一度だけ出すお知らせ（Toast を約4秒表示し、URL の ?accountDeleted=1 を消す。Client Component）
│   ├── ProgramCarousel.tsx     # /community の Program（6つのカードのスライド。自動送り・スワイプ・矢印。Client Component）
│   ├── login/
│   │   ├── page.tsx            # 認証チェック（認証済みなら /home へリダイレクト）
│   │   └── LoginForm.tsx       # ログイン・新規登録フォーム（タブ切り替え・紹介コード対応）
│   ├── register-complete/page.tsx  # 新規登録完了画面
│   ├── home/page.tsx           # ホーム（ログイン後ランディング）
│   ├── events/
│   │   ├── page.tsx            # イベント一覧
│   │   └── [id]/
│   │       ├── page.tsx        # イベント詳細
│   │       ├── BookingButton.tsx  # 予約・キャンセル・キャンセル待ち（WaitlistButton）のボタン
│   │       ├── EventOptionFields.tsx  # 選択項目の入力UI（単一=select / 複数=チェックボックスパネル）
│   │       └── checkout/
│   │           ├── page.tsx
│   │           └── CheckoutForm.tsx
│   ├── bookings/
│   │   ├── page.tsx            # 予約済みイベント一覧・キャンセル・チェックイン
│   │   └── CheckInButton.tsx   # チェックインボタン（開始30分前〜開始15分後のみ活性。受付時間は src/lib/checkinWindow.ts。size="lg" は /checkin 用の大きなボタン。Client Component）
│   ├── checkin/page.tsx        # チェックイン（下ナビ中央。本日開催の予約を大きなボタンでチェックイン。無ければ次の予約を案内）
│   ├── mypage/page.tsx         # マイページ（プロフィール・ショートカット・アカウント設定。法定ページへのリンクは最下部のフッター）
│   ├── faq/page.tsx            # よくあるご質問（質問と回答はページ内の定数。details/summary で開閉。認証必須）
│   ├── links/page.tsx           # トップページ（/）へ移るだけ（共有済みの URL 用）
│   ├── support/page.tsx        # お問い合わせ（運営とのチャット。開いた時点で運営からの返信を既読にする）
│   ├── auth/
│   │   ├── confirm/route.ts         # 再設定メールのリンク先。GET は検証せず /auth/verify へリダイレクト（リンクの先読みでトークンが消費されないように）。POST（確認ページのボタン）で token_hash を verifyOtp して /auth/reset-password へ 303
│   │   ├── verify/page.tsx          # 再設定の確認ページ（「パスワードを再設定する」ボタンのみ。ボタンで POST /auth/confirm）
│   │   ├── verify/VerifyForm.tsx    # 確認ページのフォーム（送信中はボタンを無効化して二重押しを防ぐ。Client Component）
│   │   ├── email-change/page.tsx    # メールアドレス変更の確認リンクを押したあとの結果（完了／新しいアドレスへ送信済み／使用不可／無効。ログイン不要）
│   │   ├── email-change/verify/     # 今のアドレスのリンクの確認ページ（ボタンで POST /api/account/email/confirm。ConfirmForm は二重押し防止）
│   │   └── reset-password/page.tsx  # パスワード再設定（confirm 経由でリカバリーセッション確立後に表示）
│   ├── legal/
│   │   ├── tokushoho/page.tsx   # 特定商取引法に基づく表記（認証不要・静的コンテンツ）
│   │   ├── privacy/page.tsx     # プライバシーポリシー（認証不要・静的コンテンツ）
│   │   └── terms/page.tsx       # 利用規約（認証不要・静的コンテンツ）
│   ├── impact/
│   │   ├── page.tsx            # Impact（プロフィール・参加履歴・バッジ・紹介）
│   │   └── ReferralShare.tsx   # 紹介リンクシェアボタン（Client Component）
│   ├── admin/                   # 管理者向け画面（is_admin のみアクセス可、layout.tsxでガード）
│   │   ├── layout.tsx            # 認証・管理者判定・AdminNav表示
│   │   ├── AdminNav.tsx          # 管理画面用ナビ（Client Component）
│   │   ├── page.tsx              # /admin/events へ redirect
│   │   └── events/
│   │       ├── page.tsx          # イベント一覧（中止の返金に失敗して残ったイベントは「中止・非公開」で表示）
│   │       ├── EventForm.tsx     # 作成/編集共通フォーム（Client Component）
│   │       ├── new/page.tsx      # イベント新規作成
│   │       └── [id]/
│   │           ├── page.tsx             # イベント編集
│   │           ├── DeleteEventButton.tsx  # 削除・中止ボタン（終了済み／開催中／これから で確認文を出し分け。Client Component）
│   │           └── participants/page.tsx  # 参加者一覧・CSVダウンロード導線
│   │   ├── links/                # リンク集の管理（page.tsx・LinkManager.tsx）
│   │   └── support/
│   │       ├── page.tsx          # お問い合わせ一覧（ユーザーごとのスレッド・未読数・未返信）
│   │       └── [userId]/page.tsx # 1人とのやり取り・返信（開いた時点でユーザーからのメッセージを既読にする）
│   ├── global-error.tsx         # ルートのエラーバウンダリ（Sentryへ送信）
│   └── api/
│       ├── account/delete/route.ts        # アカウント削除（auth.users の削除。予約の記録のみ残る）
│       ├── account/email/route.ts         # メールアドレス変更の申し込み（現在のパスワードを確認→保存→今のアドレスへメール）
│       ├── account/email/confirm/route.ts # 今のアドレスの確認（トークンを消費→新しいアドレスへ確定用のメール）
│       ├── auth/forgot-password/route.ts  # パスワード再設定メール送信（未認証・IPアドレスでレート制限。PKCEを使わないservice_roleクライアントでresetPasswordForEmail()を呼び、/auth/confirmのverifyOtpと互換性のあるtoken_hashを発行させる）
│       ├── bookings/[id]/cancel/route.ts   # 予約キャンセル・返金処理
│       ├── bookings/[id]/checkin/route.ts  # イベントチェックイン（時間ゲート・service_role更新）
│       ├── convert-name/route.ts          # 名前ローマ字変換（未認証・IPアドレスでレート制限）
│       ├── cron/badges/route.ts           # バッジ付与 Cron（Vercel）
│       ├── cron/cleanup/route.ts          # 古いデータの削除 Cron（毎日。お問い合わせ30日・rate_limits）
│       ├── debug/sentry/route.ts          # Sentry疎通確認（?token=<CRON_SECRET>で意図的にエラー。不一致は404）
│       ├── payments/
│       │   ├── square/route.ts             # 保存済みカードでの決済（useSavedCard）・新カードでの決済成功時の自動保存を含む
│       │   └── paypay/
│       │       ├── route.ts
│       │       └── callback/route.ts
│       ├── payment-methods/square/route.ts  # POST クレジットカードの登録/変更 / DELETE 削除（決済を伴わない、マイページから）
│       ├── signup/profile/route.ts        # サインアップ時プロフィール作成
│       ├── profile/nickname/route.ts      # ニックネーム変更（マイページから）
│       ├── support/messages/route.ts      # お問い合わせの送信（保存→運営へメール通知）
│       ├── admin/support/[userId]/messages/route.ts  # お問い合わせへの返信（管理者のみ。保存→ユーザーへメール通知）
│       ├── admin/geocode/route.ts          # イベントの住所の場所の確認（管理者のみ）
│       ├── admin/links/                    # リンク集 POST 追加 / [id] PATCH 更新・DELETE 削除（管理者のみ）
│       └── admin/events/
│           ├── route.ts                    # POST イベント作成
│           └── [id]/
│               ├── route.ts                # PATCH 更新 / DELETE 削除（これからのイベントは中止・全額返金のうえ削除）
│               └── participants/export/route.ts  # GET 参加者CSVエクスポート
├── components/
│   ├── site/                   # 公開ページ（/・/community・/shop）専用の部品と site.css
│   ├── LoadingScreen.tsx       # 全画面の読み込み画面（NavigationLoading から使う）
│   ├── NavigationLoading.tsx   # 切り替えに0.6秒以上かかるときだけ LoadingScreen を出す（ルートレイアウトに設置。loading.tsx は使わない）
│   ├── AppFooter.tsx           # ログイン後の画面（ホーム・イベント一覧・インパクト・マイページ）の最下部のフッター（ロゴ・よくあるご質問・法定ページへのリンク）
│   ├── Header.tsx              # 共通ヘッダー（トップと同じ Hibi のロゴ画像。管理者には「管理画面」リンク）
│   ├── SettingsMenu.tsx        # マイページのアカウント設定（ニックネーム変更・パスワード変更・クレジットカード登録/変更・ログアウト・アカウント削除。2026-10-16 に設定ドロワーから移設）
│   ├── SupportChat.tsx         # お問い合わせのチャット（吹き出し・入力欄。20秒ごとに新着を取り直す。ユーザー画面・管理画面で共通。Client Component）
│   ├── ReserveTabs.tsx         # 下ナビ「予約」内の切り替え（イベントを探す /events ⇔ 予約済み /bookings）
│   ├── BottomNav.tsx           # 共通フッターナビ（ホーム / 予約 / チェックイン（中央の丸ボタン） / インパクト / マイページ）
│   └── Footer.tsx              # 濃色のフッター：ロゴ・一言・連絡先（Instagram・TikTok・Email）・コピーライト・利用規約・プライバシーポリシー・特定商取引法表記へのリンク（トップ・法定ページに設置。/login・/register-complete は独自レイアウトのため未設置）
│   ├── EventTypeIcon.tsx       # イベント種別の円形ピクトグラム（イベント一覧のカード左側）
│   ├── AuthShell.tsx           # /login・/register-complete・/auth/verify・/auth/reset-password 共通の外枠（nav-bg 背景・ロゴ・白いカード）
├── lib/
│   ├── supabase/
│   │   ├── client.ts           # ブラウザ用クライアント
│   │   ├── server.ts           # サーバー用クライアント
│   │   └── service.ts          # service_role クライアント（RLSバイパス、Cron・管理者APIの一部で使用）
│   ├── admin.ts                # 管理者判定（isAdmin）
│   ├── badges.ts               # バッジ付与ロジック
│   ├── csv.ts                  # CSV生成ヘルパー
│   ├── dataRetention.ts        # 古いデータの削除（30日やり取りのないお問い合わせ・古い rate_limits）
│   ├── eventCancellation.ts    # イベント中止：確定予約のキャンセル・全額返金・ポイント払い戻し・中止のお知らせメール
│   ├── refunds.ts              # Square / PayPay の全額返金（イベント中止用）
│   ├── authStyles.ts           # 認証系画面（ログイン・登録完了・パスワード再設定）共通の入力欄・ラベル・ボタン・見出しのクラス
│   ├── date.ts                 # JST基準の日付・時刻ヘルパー（サーバーの実行タイムゾーンに依存しないための共通処理）
│   ├── googleForm.ts           # Google フォームのページから、回答用 URL・題名・開催日を読み取る（scripts/links.mjs から使用）
│   ├── linkItems.ts            # リンク集の入力チェック（https のみ・フォームの編集用 URL の拒否・開催日）と日付の表示
│   ├── mapTheme.ts             # トップの立体地図の配色を1週間ごとに入れ替える（月曜 0:00 JST）
│   ├── mapRoute.ts             # トップの立体地図で、スクロール量を会場の順番に置き換える
│   ├── siteEvents.ts           # トップの「次の開催」と月の日程（管理画面の公開中のイベントから作る）
│   ├── geocode.ts              # 会場の住所から地図の位置を調べる（国土地理院の住所検索。番地まで一致したものだけ使う）
│   ├── appMessages.ts          # ログイン後の画面で出るエラー文の英訳（API・検証ロジックは日本語で返し、表示するときに訳す）
│   ├── eventLabels.ts          # イベントの種別名と日付の表示（日本語／英語、日本時間）
│   ├── lang.ts / getLang.ts    # 公開ページとログイン後の画面の日本語／英語（Cookie hibi_lang の読み取りと、訳の出し分け）
│   ├── email.ts                # メール送信（Resend）。予約確定・キャンセル・お問い合わせの通知（運営宛て・ユーザー宛て）・キャンセル待ちの空きのお知らせ。全メール共通の外枠 emailLayout（2026-10-27、アプリと同じテイスト：クリームの背景・ロゴ画像・角丸なしの白いカード・インク色の角丸 6px のボタン・最下部に濃い帯のフッター。日時は24時間表記）。ユーザーの入力・イベント名は HTML エスケープして差し込む
│   ├── support.ts              # お問い合わせ本文の検証（1〜2000文字）とメッセージの型
│   ├── encrypt.ts              # 名前の暗号化・復号
│   ├── eventValidation.ts      # イベント入力バリデーション（管理者API用）・選択項目の検証とスナップショット組み立て
│   ├── nameValidation.ts       # 氏名・ニックネームの正規化（NFKC）と入力チェック（新規登録フォーム・登録 API・ニックネーム変更 API で共通）
│   ├── paypayReconcile.ts      # pending な PayPay 予約の照会・確定／期限切れの解放（/bookings・/events/[id] のロード時に実行）
│   ├── paypayProxy.ts          # PayPay SDK呼び出しを固定IPプロキシ経由にする一時ラッパー（PAYPAY_PROXY_URL未設定時は素通し）
│   ├── points.ts               # ポイント付与・取り消しロジック
│   ├── passwordPolicy.ts       # パスワードの形式検証（サインアップ・パスワード再設定・設定画面でのパスワード変更で共通）
│   ├── passwordUpdateError.ts  # updateUser 失敗時の原因別メッセージ（再設定画面・設定画面でのパスワード変更で共通）
│   ├── ranks.ts                # ランク定義・ランクアップ判定│   ├── rateLimit.ts            # APIレート制限（Supabaseのcheck_rate_limit RPC経由）
│   ├── squareClient.ts         # Square クライアントの共通生成（決済APIとカード保存ヘルパーで使い回す）
│   ├── squareCards.ts          # クレジットカード保存機能: Customer/Card on File の作成・保存・無効化（/api/payments/square・/api/payment-methods/square から使用）。課金・無効化の前に Square 側で本人の Customer・カードか確かめる。profiles のカード列は service_role で書く
│   ├── squareErrors.ts         # Square API のエラーコードをユーザー向けの日本語の案内に変換（Square のエラー本文は画面に出さない）
│   ├── useSquareCard.ts        # Square カード入力欄（Web Payments SDK）の読み込み・トークン化の共通フック（CheckoutForm・SettingsMenu から使用）。tokenize に 3-D セキュア用の verificationDetails を渡す
│   └── toRomaji.ts             # 日本語→ローマ字変換（kuroshiro）
├── instrumentation.ts          # Sentry初期化フック（サーバー/Edge、Next.js標準の起動フック）
└── instrumentation-client.ts   # Sentry初期化（ブラウザ側）
sentry.server.config.ts         # Sentry初期化設定（Node.jsランタイム）
sentry.edge.config.ts           # Sentry初期化設定（Edgeランタイム）
public/
└── videos/
    ├── hibi-hero.mp4           # トップの文字の中に流す動画（hibi-top.mp4 の明るい場面だけ）
    └── hibi-top.mp4            # /community の背景動画
docs/                           # ドキュメント一式
```

---

## 画面遷移

```
/ トップページ
  └─[URL を直接開く（トップにボタンは無い。2026-12-26）]→ /login ログイン・新規登録（SIGN IN / SIGN UP タブ）
                      └─[認証成功]→ /home ホーム
                                      ├─[BottomNav: 予約 →「予約済み」]→ /bookings 予約済みイベント一覧（キャンセル）
                                      ├─[BottomNav: 予約]→ /events イベント一覧 ⇔（上部の切り替え）/bookings 予約済み
                                      │                         └─[タップ]→ /events/[id] 詳細
                                      │                                         └─[予約]→ /events/[id]/checkout 決済
                                      ├─[BottomNav: チェックイン]→ /checkin（本日の予約のチェックイン）
                                      ├─[BottomNav: インパクト]→ /impact
                                      │                         （プロフィール・参加履歴・バッジ・紹介コード・シェア）
                                      └─[BottomNav: マイページ]→ /mypage（プロフィール・アカウント設定・ログアウト・退会）

/login?ref=コード  ←── /impact の紹介リンク経由（SIGN UP タブが自動選択される）

/login「パスワードを忘れた」→ リセットメール送信 → /auth/reset-password（メールのリンクから遷移・新パスワード設定）→ /home
```

管理者（`profiles.is_admin = true`）は `/admin/events` から独立してイベント管理・参加者管理を行う。一般ユーザー導線とは接続しない（URLを直接開く運用）。管理者以外が `/admin/*` にアクセスした場合は `/home` へリダイレクトする。

`/` と法定ページの下部に共通 `Footer`（`src/components/Footer.tsx`）を設置し、`/legal/terms`（利用規約）・`/legal/privacy`（プライバシーポリシー）・`/legal/tokushoho`（特定商取引法に基づく表記）へ遷移できる。この3画面は認証不要。フッターには Instagram・TikTok の公式アカウント（新しいタブで開く）とメールアドレスを並べる。URL・アドレスは `src/components/Footer.tsx` の `CONTACT_LINKS` で管理する。`/login`・`/register-complete` は独自レイアウト（`AuthShell`：ロゴ＋カードのフォーム）のため `SiteHeader`・`Footer` とも設置しない（利用規約・プライバシーポリシーへのリンクは新規登録フォーム内の同意文言から遷移できる）。

### BottomNav 構成（全認証済み画面共通）

| タブ | アイコン | リンク先 |
|------|---------|---------|
| ホーム | 家アイコン | `/home` |
| 予約 | カレンダーアイコン | `/events`（`/bookings` でも選択中） |
| チェックイン | 中央の大きな丸ボタン | `/checkin` |
| インパクト | ハートアイコン | `/impact` |
| マイページ | 人アイコン | `/mypage` |

2026-10-16 に依頼者の指定で3タブ（Home / Event / Impact）から変更。ヘッダーの歯車アイコン（設定ドロワー）は撤去し、設定はマイページへ移した。

---

## データフロー

### ページ描画（Server Components）
```
リクエスト → Next.js Server Component → Supabase（server.ts）→ HTML 返却
```

### インタラクション（Client Components）
```
ユーザー操作 → Client Component → Supabase（client.ts）or API Route → UI 更新
```

### 決済フロー
```
ユーザー → CheckoutForm → POST /api/payments/square or paypay
  → 外部決済 API → 成功時 bookings テーブルに insert → /events/[id]?booked=1 へリダイレクト
```

PayPay は支払い後にサイトへ戻らないことがある（PayPay アプリで支払った場合など）ため、コールバック（`/api/payments/paypay/callback`）に加えて、`/bookings` と `/events/[id]` のロード時に `reconcilePendingPayPayBookings`（`src/lib/paypayReconcile.ts`）が本人の `pending` な PayPay 予約を PayPay に照会する。支払い完了なら `paid` に確定して確認メールを送り、PayPay が失敗・取消・期限切れ（`FAILED`/`CANCELED`/`EXPIRED`）と明示したまま 30 分（`PENDING_PAYPAY_TTL_MS`）を過ぎた予約は、削除して充当ポイントを払い戻す（席の占有防止）。照会結果が想定外（未知の状態・エラー応答）の場合は、支払い済みの予約を誤って消さないよう 24 時間（`UNKNOWN_STATUS_TTL_MS`）まで削除しない。照会には QR コード決済用の `GetCodePaymentDetails` を使う（`GetPaymentDetails` は別方式用で、QR 決済では完了と判定できない）。更新・削除は `payment_status = pending` を条件にするため、確定済みの予約は消えず、メールも二重送信されない。

---

## Supabase 利用方針

| 用途 | 使用するクライアント |
|------|-------------------|
| Server Components・API Routes | `src/lib/supabase/server.ts` |
| Client Components | `src/lib/supabase/client.ts` |

- RLS（Row Level Security）を全テーブルに適用する
- 直接 SQL は書かず、Supabase クライアント経由でアクセスする
