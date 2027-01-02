# Hibi フィットネスコミュニティ Web アプリ 設計書

**Version:** 1.0  
**Date:** 2026-06-14  
**Author:** Hibi 開発チーム

---

## 1. システム構成

| レイヤー | 技術 |
|---------|------|
| フロントエンド | Next.js 16（App Router） |
| バックエンド | Next.js API Routes / Supabase Functions |
| データベース | Supabase（PostgreSQL） |
| 認証 | Supabase Auth（メール + パスワード） |
| 決済 | Square API + PayPay API |
| ホスティング | Vercel |
| スタイリング | Tailwind CSS v4 |

---

## 2. DB 設計

### profiles

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK、auth.users と連携 |
| name | text | 氏名（暗号化）。管理者画面・CSVエクスポート・メール等、本人特定が必要な場面でのみ使用 |
| name_kana | text | フリガナ「セイ メイ」（カタカナ・暗号化）。新規登録で入力（2026-10-25 追加、`033_name_kana.sql`）。それ以前のユーザーは null。退会時は null |
| nickname | text | ニックネーム（平文、最大20文字）。ユーザーが見るUI画面の表示名はすべてこちらを使用する。新規登録ではフリガナのメイをそのまま入れる（2026-10-25 から。ニックネームの入力欄は廃止）。マイページで変更できる。入力ルールは `src/lib/nameValidation.ts`（下記「氏名・ニックネームの入力ルール」） |
| avatar_url | text | プロフィール画像 |
| referral_code | text | UNIQUE、紹介コード |
| referred_by | uuid | FK → profiles.id |
| points | integer | 累計ポイント |
| is_admin | boolean | 管理者フラグ。既定値 false。付与は Supabase Studio から手動 UPDATE（@docs/authdesign.md 参照） |
| square_customer_id | text | Square の Customer ID（クレジットカード保存機能用）。カード未登録の間は null |
| square_card_id | text | Square の Card ID（Card on File）。カード未登録の間は null |
| card_brand | text | 保存済みカードのブランド（例: VISA）。表示専用、生のカード番号は保存しない |
| card_last4 | text | 保存済みカードの下4桁。表示専用 |
| card_exp_month | integer | 保存済みカードの有効期限（月） |
| card_exp_year | integer | 保存済みカードの有効期限（年） |
| created_at | timestamptz | |

#### 氏名・ニックネームの入力ルール（2026-10-07 改訂）

新規登録フォーム・`POST /api/signup/profile`・`POST /api/profile/nickname` で共通の `src/lib/nameValidation.ts` を使う。判定前に NFKC で正規化（全角英数字→半角、半角カナ→全角、全角スペース→半角）し、前後の空白を除いて連続する空白を1つにまとめた値を保存する。文字数はコードポイント単位（「𠮷」も1文字）。

| 項目 | 文字数 | 使える文字 | 不可 |
|------|-------|-----------|------|
| 氏名（name） | 1〜30 | 漢字（々・〆・異体字の「﨑」「𠮷」等を含む）・ひらがな・カタカナ・英字・スペース、文字間の「ー」「・」 | 数字・記号・絵文字・アクセント付きの文字（José 等）・ハイフン・アポストロフィ。「ー」「・」だけの名前 |
| ニックネーム（nickname） | 1〜20 | 氏名の文字＋数字 | 記号・絵文字。「ー」「・」だけのニックネーム |
| フリガナ（セイ・メイ、それぞれ） | 1〜20 | カタカナと「ー」（ひらがな・半角カナはカタカナに揃え、空白は取り除く。`validateKana`） | 漢字・英数字・記号。「ー」だけ |

新規登録の氏名は「姓」「名」の2欄で入力し、「姓 名」とつないで従来どおり name に保存する（2026-10-25）。

ローマ字氏名（name_roman）は `src/lib/toRomaji.ts` で変換し（2026-10-25 から、漢字の読み間違いを避けるためフリガナ「セイ メイ」から変換する）、中黒等の記号は空白に置き換える（登録 API の name_roman チェックを通すため）。変換できない異体字は漢字のまま残る。

### events

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| title | text | イベント名 |
| description | text | 説明文 |
| event_type | text | yoga / training / running / boxing / pilates / agriculture（農業体験。2027-01-02 追加、`041_add_agriculture_event_type.sql`） |
| start_at | timestamptz | 開催日時 |
| end_at | timestamptz | 終了日時 |
| location | text | 開催場所 |
| address | text | 会場の住所（任意、200文字以内。2026-12-31 追加、`040_event_map_position.sql`） |
| map_lng / map_lat | double precision | 住所から調べた位置。トップの立体地図で使う。保存時に API が入れ、住所が無ければ null |
| meeting_place | text | 集合場所（開催場所とは別の具体的な待ち合わせ情報。任意） |
| remarks | text | 備考（説明文とは別の自由記述欄。任意） |
| belongings | text | 持ち物設定（参加者が持参すべき物の自由記述欄。任意） |
| capacity | integer | 定員 |
| price | integer | 価格（円） |
| status | text | draft / published / cancelled |
| created_at | timestamptz | |

### event_options

イベントごとの「選択項目」。管理者がイベント作成/編集時に任意個数（最大10）設定でき、ユーザーはイベント詳細画面でプルダウン選択してから予約する。**金額・ポイント・返金には一切影響しない**（無料の情報項目）。

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| event_id | uuid | FK → events.id（`on delete cascade`） |
| label | text | 項目名（例「Tシャツサイズ」）。1〜50文字 |
| choices | jsonb | 選択肢の文字列配列。1〜20個、各1〜50文字、重複不可 |
| multi_select | boolean | 複数選択可。既定 false |
| required | boolean | 回答必須。既定 false |
| sort_order | integer | 表示順 |
| created_at | timestamptz | |

編集時は置き換え方式（既存の `event_options` を全削除して再作成）。既存予約の回答は `bookings.option_selections` にスナップショット済みのため影響しない。

### bookings

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| user_id | uuid | FK → profiles.id |
| event_id | uuid | FK → events.id |
| payment_method | text | square / paypay / free |
| payment_status | text | pending / paid / refunded |
| payment_id | text | 決済 ID |
| status | text | confirmed / cancelled |
| points_used | integer | 予約時に充当したポイント数（1pt = 1円）。デフォルト0 |
| amount_charged | integer | Square / PayPay に実際に請求した金額（円）。ポイント全額充当時は0。価格変動時の返金額算出にはこの値を使う（`events.price` は使わない） |
| option_selections | jsonb | 予約時の選択項目（`event_options`）の回答スナップショット。形: `[{ "option_id": uuid, "label": text, "values": [text] }]`。既定 `[]`。決済額・返金には無関係 |
| checked_in_at | timestamptz | チェックイン日時。`null` = 未チェックイン。**チェックインが「参加」の唯一の条件**（参加ポイント・月間ボーナス・クラスバッジ・ランクの累計参加回数はチェックイン済みの予約のみでカウント）。ユーザーがイベント開始30分前〜開始15分後の間に（2026-10-25 に「開始〜終了」から変更。`src/lib/checkinWindow.ts`） `POST /api/bookings/[id]/checkin` でセットする。書き込みは API が service_role で行う（`bookings` の UPDATE RLS は不可のまま） |
| event_title / event_start_at / event_end_at / event_type | text / timestamptz / timestamptz / text | イベントのスナップショット（2026-10-27 追加、`035_retain_booking_records.sql`）。予約作成時にトリガーで `events` から写し、イベントの編集時も同期する。イベントを削除しても参加回数・参加ポイント・バッジ・支払いの記録が分かるよう、`points.ts`・`badges.ts` はこちらを使う |
| created_at | timestamptz | |

**記録の保持（2026-10-27）**：`bookings.user_id` → `profiles`、`bookings.event_id` → `events` の外部キーは `on delete set null`。退会（`auth.users` の削除）やイベントの削除で予約は消えず、誰の・どのイベントのものか分からない形で、支払いの記録として残る。

**自動削除（毎日、`GET /api/cron/cleanup`）**：お問い合わせは最後のやり取りから30日たったスレッドを丸ごと削除する（`src/lib/dataRetention.ts`）。`rate_limits` は1日より古い行を削除する。リンク集（`link_items`）は開催日が過ぎた行を削除する。

### badges

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| name | text | バッジ名 |
| description | text | 説明 |
| condition_type | text | monthly_first_running / monthly_first_yoga / monthly_first_training / monthly_first_boxing / monthly_first_pilates / monthly_first_agriculture / monthly_event_count / monthly_referral_count |
| condition_value | integer | 達成条件の数値 |
| icon_url | text | アイコン画像 |

### user_badges

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| user_id | uuid | FK → profiles.id |
| badge_id | uuid | FK → badges.id |
| period | text | 対象月（"YYYY-MM"）。`(user_id, badge_id, period)` で複合ユニーク制約 |
| earned_at | timestamptz | 取得日時 |

### referrals

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| referrer_id | uuid | FK → profiles.id（紹介した人） |
| referee_id | uuid | FK → profiles.id（紹介された人） |
| status | text | pending / rewarded |
| rewarded_at | timestamptz | ポイント付与日時 |
| created_at | timestamptz | |

### journals（2026-09-13 現フェーズ対象外：機能停止中。テーブル・既存データは保持、新規収集なし）

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| user_id | uuid | FK → profiles.id |
| recorded_at | date | 記録日 |
| mood | integer | 気分スコア（1〜5） |
| energy | integer | 体調スコア（1〜5） |
| note | text | 自由記述（任意） |
| created_at | timestamptz | |

### support_messages（2026-10-17 追加、`031_support_messages.sql`）

ユーザーと運営のお問い合わせチャット。ユーザー1人につき1本のスレッド（`user_id` で束ねる）。

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| user_id | uuid | FK → profiles.id（`on delete cascade`）。スレッドの持ち主 |
| sender | text | user / admin |
| body | text | 本文（1〜2000文字。DB の check 制約と `src/lib/support.ts` の `validateSupportBody` で検証） |
| read_by_user_at | timestamptz | 運営からのメッセージをユーザーが読んだ日時（`/support` を開いた時点） |
| read_by_admin_at | timestamptz | ユーザーからのメッセージを運営が読んだ日時（`/admin/support/[userId]` を開いた時点） |
| created_at | timestamptz | |

RLS は SELECT のみ（本人のスレッド、または管理者）。書き込みは API が本人確認・管理者確認のうえ service_role で行う。本文は暗号化しない（運営が読んで返信するための問い合わせ内容。氏名等の登録情報ではない）。

### event_waitlist（2026-10-25 追加、`034_event_waitlist.sql`）

イベントのキャンセル待ち。満席の公開イベントで、まだ予約していないユーザーが登録できる。席が空いたら（予約のキャンセル・PayPay の未払い予約の解放・管理画面での定員の変更）、登録者全員にメールで知らせ（先着順で予約）、行を削除してキャンセル待ちを終了する（`src/lib/waitlist.ts` の `notifyWaitlistIfSeatsOpen`）。予約しそびれて再び満席になったら、本人がもう一度登録する。

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| event_id | uuid | FK → events.id（`on delete cascade`） |
| user_id | uuid | FK → profiles.id（`on delete cascade`） |
| created_at | timestamptz | |

`(event_id, user_id)` で一意。RLS は SELECT のみ（本人、または管理者）。登録・取り消し・通知後の削除は API が service_role で行う。退会済みのユーザー（メールアドレスを置き換え済み）には送らない。

### email_change_requests（2026-11-01 追加、`038_email_change_requests.sql`）

メールアドレス変更の申し込み。今のアドレスに届くリンクが押されるまで、変更を進めないために使う（@docs/authdesign.md 参照）。

| カラム | 型 | 備考 |
|--------|-----|------|
| user_id | uuid | PK、FK → profiles.id（`on delete cascade`）。1人1件で、申し込み直すと置き換わる |
| new_email | text | 新しいメールアドレス（暗号化） |
| token_hash | text | UNIQUE。メールのリンクのトークンの SHA-256。トークン自体は保存しない |
| expires_at | timestamptz | 有効期限（30分） |
| created_at | timestamptz | |

RLS は有効で、ポリシーは設けない（読み書きは API が service_role で行う）。リンクを押すと行を消し、期限切れの行は毎日の `/api/cron/cleanup` が消す。

### link_items（2026-12-26 追加、`039_link_items.sql`）

リンク集（トップページ `/`）に載せるリンク。入力チェックは `src/lib/linkItems.ts` の `validateLinkItem`。

| カラム | 型 | 備考 |
|--------|-----|------|
| id | uuid | PK |
| title | text | 1〜50文字 |
| url | text | https のみ、2000文字以内 |
| event_date | date | 開催日（日本時間）。翌日から公開ページに出ない。null は期限なし |
| is_visible | boolean | 公開ページに表示するか。既定 true |
| created_at | timestamptz | |

RLS：SELECT は全員（表示中かつ期限内のもののみ）、管理者は全件。INSERT / UPDATE / DELETE は管理者のみ。

Claude Code からの登録（`scripts/links.mjs`、手順は `.claude/skills/add-link/SKILL.md`）は、手元の `.env.links.local` の鍵を使い service_role で書く。同じ URL は更新になる。

### rate_limits

API のレート制限用の内部管理テーブル。`src/lib/rateLimit.ts` の `checkRateLimit()` から `check_rate_limit` RPC（service_role専用）経由でのみ読み書きされる。ユーザーやadmin画面から直接参照することはない。

| カラム | 型 | 備考 |
|--------|-----|------|
| key | text | PK。`"payment:<user_id>"` 等、用途とユーザーID/IPを組み合わせた文字列 |
| count | integer | 直近の時間窓内のリクエスト数 |
| window_start | timestamptz | 時間窓の開始時刻 |

決済系API・クレジットカード登録/変更/削除・サインアッププロフィール作成・チェックイン・予約キャンセル・アカウント削除・メールアドレス変更の申し込み・名前のローマ字変換・パスワード再設定メール送信（未認証の2つはIPアドレス単位）に適用（ジャーナルは2026-09-13に機能停止したため対象外）。RPC呼び出し自体が失敗した場合は fail open（正規のリクエストを誤ってブロックしない）。

---

## 3. API 設計

| メソッド | エンドポイント | 説明 | 認証 |
|---------|--------------|------|------|
| POST | `/api/payments/square` | Square 決済処理（予約作成込み）。`useSavedCard:true` で保存済みカードに直接課金。新しいカードで支払った場合は決済成功後に自動でカードを保存する（クレジットカード保存機能、5-2参照） | 必要 |
| POST | `/api/payment-methods/square` | クレジットカードの登録・変更（決済を伴わない。マイページから） | 必要（本人のみ） |
| DELETE | `/api/payment-methods/square` | 登録済みクレジットカードの削除 | 必要（本人のみ） |
| POST | `/api/payments/paypay` | PayPay 決済処理（予約作成込み。確定はコールバックまたは `/bookings`・`/events/[id]` ロード時の照会で行う。`docs/architecture.md` の決済フロー参照） | 必要 |
| POST | `/api/bookings/[id]/cancel` | 予約キャンセル・返金処理（席が空くので、キャンセル待ちの人へ通知する） | 必要 |
| POST | `/api/events/[id]/waitlist` | キャンセル待ちの登録（満席の公開イベント・未予約・開始前のみ。10回/60秒のレート制限） | 必要（本人のみ） |
| DELETE | `/api/events/[id]/waitlist` | キャンセル待ちの取り消し | 必要（本人のみ） |
| POST | `/api/bookings/[id]/checkin` | イベントチェックイン（開始30分前〜開始15分後の間のみ。冪等）。成功時にクラスバッジ・ランクを再判定し、紹介経由の初回参加なら紹介報酬（双方200pt）を付与 | 必要（本人のみ） |
| POST | `/api/signup/profile` | サインアップ時プロフィール作成・`referrals` を `pending` で作成（報酬付与は初回イベント参加後）。登録直後の1回だけ（性別が登録済みなら 409。後から紹介コードを付けたり氏名を書き換えたりさせない） | 必要 |
| POST | `/api/profile/nickname` | ニックネーム変更（マイページから） | 必要（本人のみ） |
| POST | `/api/support/messages` | お問い合わせの送信（運営へメールで通知。10回/60秒のレート制限） | 必要（本人のみ） |
| POST | `/api/admin/support/[userId]/messages` | お問い合わせへの返信（ユーザーへメールで通知。退会済みには送らない） | 必要（管理者のみ） |
| POST | `/api/convert-name` | 名前ローマ字変換 | 不要（未認証で呼ばれる。IPアドレスでレート制限） |
| POST | `/api/auth/forgot-password` | パスワード再設定メール送信 | 不要（未認証で呼ばれる。IPアドレスでレート制限） |
| POST | `/api/account/delete` | アカウント削除（`auth.users` を削除し、関連データも連鎖して削除。予約＝支払いの記録だけは `user_id` を null にして保持。終了前の予約がある間は不可） | 必要（本人のみ、管理者は不可） |
| POST | `/api/account/email` | メールアドレス変更の申し込み（マイページから。現在のパスワードを確認して保存し、今のアドレスへ確認メールを送る。5回/600秒のレート制限。2026-10-24 追加、2026-11-01 変更。@docs/authdesign.md 参照） | 必要（本人のみ） |
| POST | `/api/account/email/confirm` | 今のアドレスのリンクの確認ページから呼ばれ、新しいアドレスへ確認メールを送る。そのリンクで切り替わる（2026-11-01 追加。10回/600秒、IP 単位） | 不要（メールのトークン） |
| GET | `/api/cron/badges` | 月次バッジボーナス付与（Vercel Cron。GETのみexport、Vercel Cronの既定に合わせた実装） | 不要（Cron Secret） |
| GET | `/api/cron/cleanup` | 古いデータの削除（毎日 3:00 JST。30日やり取りのないお問い合わせ・古い `rate_limits`・開催日を過ぎた `link_items`） | 不要（Cron Secret） |
| POST | `/api/rank/notify` | ランクアップ通知の既読化 | 必要 |
| POST | `/api/admin/geocode` | イベントの住所の場所の確認（国土地理院の住所検索） | 必要（管理者のみ） |
| POST | `/api/admin/links` | リンク集のリンクの追加 | 必要（管理者のみ） |
| PATCH / DELETE | `/api/admin/links/[id]` | リンク集のリンクの更新・削除 | 必要（管理者のみ） |
| POST | `/api/admin/events` | イベント作成（`event_options` の作成を含む） | 必要（管理者のみ） |
| PATCH | `/api/admin/events/[id]` | イベント更新（`event_options` を置き換え方式で更新） | 必要（管理者のみ） |
| DELETE | `/api/admin/events/[id]` | イベント削除（物理削除。終了済みはそのまま削除、開催中は不可、これからのイベントは「中止」として確定予約を全額返金・ポイント払い戻し・中止のお知らせメール（`src/lib/eventCancellation.ts`）のあと削除。返金に失敗した予約があれば削除せず非公開にして 500） | 必要（管理者のみ） |
| GET | `/api/admin/events/[id]/participants/export` | 参加者一覧の CSV エクスポート | 必要（管理者のみ） |

イベント一覧・詳細・プロフィールの取得は API Routes を介さず、Server Component から Supabase に直接クエリする（`docs/architecture.md` のデータフロー参照）。管理画面のイベント一覧・編集・参加者一覧も同様に Server Component から直接クエリし、書き込み（作成・更新・削除・CSV）のみ上記 API Routes を介する。`event_options` の取得（イベント詳細・決済画面・管理編集画面）も Server Component から直接クエリする。選択項目の回答は決済 API（`/api/payments/*`）でサーバー側検証（必須・選択肢の妥当性・単一/複数）してから `bookings.option_selections` に保存する。

---

## 4. ポイント設計

| アクション | 付与ポイント | 付与タイミング | 失効 |
|-----------|------------|--------------|------|
| ~~ジャーナル回答（1日1回）~~ | ~~3pt~~ | 2026-09-13 機能停止中（次フェーズで再実装予定） | - |
| イベント参加（ランク別 30〜100pt） | ランク依存 | **チェックイン済み** かつ イベント翌日以降、ホーム画面ロード時 | なし |
| 月間全イベント参加ボーナス | 500pt | 月末を過ぎた後、ホーム画面ロード時（その月の公開イベントすべてに**チェックイン済み**の場合） | なし |
| 紹介者への報酬 | 200pt | 被紹介者が初めてイベントにチェックインした時点（`POST /api/bookings/[id]/checkin` から `src/lib/referrals.ts` の `checkAndAwardReferralReward` を呼ぶ。付与漏れの保険として被紹介者のホーム画面ロード時にも呼ぶ。冪等）。2026-10-18 に「イベント終了後のホーム画面ロード時」から変更 | なし |
| 被紹介者への報酬 | 200pt | 同上（紹介者分と同時に付与） | なし |
| バッジ獲得数ボーナス（月次） | 3〜4個:100pt / 5〜7個:200pt / 8〜9個:300pt / 10個以上:400pt（2026-10-25 に 3個:300 / 5個:500 / 9個:1000 から変更） | 翌月1日 Cron 実行時 | なし |

**キャンセル時のポイント取り消し：** 予約キャンセル時、`event_participation` で付与済みのポイントを `points_log` から削除し `profiles.points` から減算する。`decrement_points` RPC を使用（最低0ptで保護）。

## 4-1. ポイントによる予約割引

イベント予約時、保有ポイントを 1pt = 1円としてその場で参加費に充当できる（`bookings.points_used`）。上限は参加費全額（0円決済も可）。

- 充当は `spend_points` RPC（残高が足りる場合のみ原子的に減算し成否を返す）で行い、`points_log`（reason: `booking_discount`）に記録する
- 決済額（Square / PayPay への請求額）は `参加費 - 充当ポイント`。0円になる場合は決済自体をスキップし、`payment_status` を即時 `paid` にする
- 決済成功後に予約作成が失敗した場合は、決済（あれば）とポイント充当の両方を取り消す（`src/lib/points.ts` の `refundUsedPoints` を使用）
- **キャンセル時：** キャンセルポリシー（2日前まで）を満たす場合、現金分の返金と同時に充当ポイントも全額 `profiles.points` へ払い戻す。2日前を過ぎた（前日・当日の）キャンセルは現金の返金はないが、充当ポイントは払い戻す（2026-10-28、依頼者の指定で「ポイントも払い戻し対象外」から変更）

---

## 5. バッジ設計

バッジは**月間バッジ**のみ（累計参加数によるマイルストーンバッジは廃止）。`period`（"YYYY-MM"）単位で毎月リセットされ、`condition_type` + `condition_value` の組み合わせで判定する。クラス系バッジ（初参加・回数）は**チェックイン済み**の予約のみをカウントし、チェックイン時（`POST /api/bookings/[id]/checkin`）と月末 Cron で判定する。

| バッジ名 | 条件 | condition_type | condition_value |
|---------|------|----------------|-----------------|
| Running First | 今月ランニングクラスに初参加 | monthly_first_running | 1 |
| Yoga First | 今月ヨガクラスに初参加 | monthly_first_yoga | 1 |
| Training First | 今月トレーニングクラスに初参加 | monthly_first_training | 1 |
| Boxing First | 今月ボクシングクラスに初参加 | monthly_first_boxing | 1 |
| Pilates First | 今月ピラティスクラスに初参加 | monthly_first_pilates | 1 |
| Agriculture First | 今月農業体験に初参加 | monthly_first_agriculture | 1 |
| 3 Classes | 今月3回クラスに参加 | monthly_event_count | 3 |
| 5 Classes | 今月5回クラスに参加 | monthly_event_count | 5 |
| Bridge Builder | 今月友人を1人招待 | monthly_referral_count | 1 |
| Community Recruiter | 今月友人を3人招待 | monthly_referral_count | 3 |
| Ambassador | 今月友人を5人招待 | monthly_referral_count | 5 |

バッジ自体にポイント付与はなく、月間の獲得数に応じたボーナスポイント（3〜4個:100pt / 5〜7個:200pt / 8〜9個:300pt / 10個以上:400pt、最高ティアのみ付与。2026-10-25 変更）を翌月1日の Cron で一括付与する（4. ポイント設計を参照）。

---

## 5-2. クレジットカード保存機能（2026-09-29 追加）

決済画面でカードを入力して支払うと、決済成功後に自動でカードが保存され（保存の要否をユーザーに選ばせるチェックボックス等は設けない）、2回目以降の決済ではカード入力を省略してその保存済みカードで支払える。マイページ（`/mypage`）からも、決済とは無関係にカードを事前登録・変更できる。1ユーザーにつき保存できるカードは1枚（新しいカードを保存すると古いカードは無効化して差し替える）。PayPay は対象外。

生のカード番号・CVV は Square Web Payments SDK がブラウザ上でトークン化した時点で Square 側に渡り、Hibi のサーバーには一切届かない。Hibi が保存するのは Square の識別子（`square_customer_id`・`square_card_id`）と、表示用の非機微情報（ブランド・下4桁・有効期限）のみで、PCI DSS 上も暗号化対象の機微情報ではない（`docs/codingstandards.md` の氏名等の暗号化ルールの対象外、nickname と同じ扱い）。

**カードを保存する順序**（2026-10-07 変更）：Square 公式の charge-and-store の手順どおり、「課金してから、成功した決済からカードを保存する」順序で実装している。

1. ブラウザで `tokenize()` に本人認証（3-D セキュア）用の `verificationDetails`（`intent: "CHARGE_AND_STORE"`・金額・`currencyCode: "JPY"`・`billingContact: { countryCode: "JP" }`）を渡してノンスを得る。カード会社が求める場合は Square の認証画面が表示される
2. ノンスを `sourceId` に、`customerId` を添えて `Payments.CreatePayment`（＝課金）
3. 課金に成功したら、その **決済の ID** を `sourceId` にして `Cards.CreateCard`（＝カードの保存）→ `profiles` に書き込み、古い保存カードを `Cards.DisableCard` で無効化

カードの保存に失敗しても、予約・決済は確定済みとして成功を返す（そのカードが保存されないだけ。失敗は Sentry に `area=square_card_save` で記録）。以前は「保存してから課金する」順序だったが、Square に保存できないカード（本番で JCB カードの `INVALID_CARD_DATA` を確認、2026-10-04）だと支払い自体ができなくなるため変更した。設定画面からの登録は `intent: "STORE"` でノンスを得て、ノンスをそのまま `Cards.CreateCard` に渡す。

Square のエラー本文はユーザーに表示しない。`src/lib/squareErrors.ts` でエラーコードを日本語の案内（カードが利用できない・セキュリティコード・有効期限・残高不足など）に変換し、詳細は Sentry に記録する。共通ロジックは `src/lib/squareCards.ts` にまとめ、決済 API（`/api/payments/square`）と設定画面用 API（`/api/payment-methods/square`）の両方から呼ぶ。カード入力欄の読み込み・トークン化ロジックも `src/lib/useSquareCard.ts` に共通化し、`CheckoutForm.tsx`・`SettingsMenu.tsx` の両方から使う。

---

## 6. 実装順序

| ステップ | 内容 | 状態 |
|---------|------|------|
| Step1 | Next.js・Supabase・認証フロー | ✅ 完了 |
| Step2 | イベント一覧・詳細・予約・決済 | ✅ 完了 |
| Step3 | マイページ・参加履歴・累計カウント | ✅ 完了 |
| Step4 | ポイント・バッジ | ✅ 完了 |
| Step5 | 紹介コード・報酬付与 | ✅ 完了 |
| Step6 | ジャーナル機能（当日記録のみ） | 🛑 2026-09-13 機能停止（次フェーズで再実装予定） |
| Step7 | テスト・Vercel デプロイ・本番切り替え | 進行中（Vercel連携済み。Square 本番反映済み・実決済/返金を本番で確認（2026-09-03）。PayPay も本番で決済・予約確定・キャンセル返金・確認メール・未払い予約の自動解放まで確認済み（2026-09-23。@docs/testplan.md の 4-6・BUG-13 参照）。残りは未確認項目の消化（@docs/testplan.md セクション20）） |
| Step8 | 管理者機能（イベントCRUD・参加者一覧・CSVエクスポート） | ✅ 完了 |
