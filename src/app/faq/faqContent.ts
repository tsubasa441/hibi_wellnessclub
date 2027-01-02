import type { Lang } from "@/lib/lang";

type FaqGroup = { category: string; items: { q: string; a: string }[] };

const JA: FaqGroup[] = [
  {
    category: "予約・お支払い",
    items: [
      {
        q: "イベントはどうやって予約しますか？",
        a: "下のメニューの「予約」からイベントを選び、詳細画面の「予約する」から手続きしてください。有料のイベントは、お支払いが完了した時点で予約が確定します。",
      },
      {
        q: "お支払い方法を教えてください。",
        a: "クレジットカード（Square）とPayPayがご利用いただけます。保有しているポイントを、1ポイント＝1円として参加費に充てることもできます。",
      },
      {
        q: "クレジットカードを登録しておけますか？",
        a: "一度クレジットカードでお支払いいただくと、そのカードが自動で登録され、次回からはカード番号の入力を省けます。マイページのアカウント設定から、事前の登録や変更もできます。",
      },
      {
        q: "予約をキャンセルしたいです。",
        a: "「予約」の「予約済み」からキャンセルできます。イベント開催日の2日前までのキャンセルは、お支払いいただいた金額を全額返金し、使ったポイントも払い戻します。前日・当日のキャンセルは返金の対象外ですが、使ったポイントは払い戻します。",
      },
      {
        q: "返金はいつ反映されますか？",
        a: "お支払いに使った決済手段（クレジットカード／PayPay）を通じて返金します。反映されるまでの期間は、カード会社・PayPayによって異なります。",
      },
    ],
  },
  {
    category: "参加・チェックイン",
    items: [
      {
        q: "チェックインとは何ですか？",
        a: "イベントに参加したことを記録する操作です。当日、下のメニュー中央の「チェックイン」から、イベントの開始30分前から開始15分後までの間に行ってください。この時間を過ぎるとチェックインできません。チェックインした予約だけが参加として数えられ、ポイント・バッジ・ランクの対象になります。",
      },
      {
        q: "チェックインを忘れてしまいました。",
        a: "イベントの開始15分後を過ぎるとチェックインはできません。お手数ですが、マイページの「お問い合わせ」からご連絡ください。",
      },
    ],
  },
  {
    category: "ポイント・ランク・バッジ",
    items: [
      {
        q: "ポイントはどうやって貯まりますか？",
        a: "イベントへの参加（ランクに応じて1回30〜100ポイント）、友人の紹介（200ポイント）、その月の公開イベントすべてへの参加（500ポイント）、月間バッジの獲得数に応じたボーナス（3個で100、5個で200、8個で300、10個で400ポイント）で貯まります。参加ポイントは、参加後にホーム画面を開いたときにまとめて付与されます。",
      },
      {
        q: "ポイントに有効期限はありますか？",
        a: "有効期限はありません。ポイントは参加費への充当にのみ使え、現金や他の商品との交換、他の方への譲渡はできません。",
      },
      {
        q: "ランクはどうやって上がりますか？",
        a: "累計の参加回数（上位のランクでは、紹介して参加につながった人数も）に応じて、Seed（種）からAncient Tree（大樹）までの8段階で上がります。一度上がったランクが下がることはありません。条件はインパクト画面の「ランクについて」で確認できます。",
      },
      {
        q: "バッジとは何ですか？",
        a: "月ごとの参加状況や紹介の数に応じてもらえる、その月だけのバッジです。毎月リセットされ、インパクト画面で確認できます。",
      },
    ],
  },
  {
    category: "友人の紹介",
    items: [
      {
        q: "友人を紹介するにはどうすればいいですか？",
        a: "インパクト画面にあるあなたの紹介コード（またはシェア用のリンク）を友人に送ってください。友人が新規登録のときに紹介コードを入力し、初めてイベントにチェックインした時点で、あなたと友人の両方に200ポイントが付与されます。",
      },
    ],
  },
  {
    category: "アカウント",
    items: [
      {
        q: "ニックネームやパスワードを変更したいです。",
        a: "マイページのアカウント設定から変更できます。",
      },
      {
        q: "パスワードを忘れてしまいました。",
        a: "ログイン画面の「パスワードをお忘れの方」からメールアドレスを入力すると、再設定用のメールが届きます。メールが届かない場合は、迷惑メールフォルダもご確認ください。",
      },
      {
        q: "退会するにはどうすればいいですか？",
        a: "マイページの「退会」から退会できます。これからのイベントの予約がある場合は、先に予約をキャンセルしてください。退会するとアカウントとポイント・バッジ・お問い合わせ等のデータは削除され、元に戻せません。残っているポイントも使えなくなりますのでご注意ください。",
      },
      {
        q: "運営に問い合わせたいです。",
        a: "マイページの「お問い合わせ」から、運営とメッセージでやり取りできます。返信があると、メールでお知らせします。",
      },
    ],
  },
];

// 日本語を直したら、同じ項目の英語も直す
const EN: FaqGroup[] = [
  {
    category: "Booking & payment",
    items: [
      {
        q: "How do I book an event?",
        a: "Tap “Events” in the menu at the bottom, choose an event and press “Book now” on its page. For paid events, your booking is confirmed once the payment is complete.",
      },
      {
        q: "How can I pay?",
        a: "You can pay by credit card (Square) or PayPay. You can also use your points towards the fee, at 1 point = ¥1.",
      },
      {
        q: "Can I save my credit card?",
        a: "Once you pay by credit card, that card is saved automatically, so you will not need to enter it next time. You can also add or change a card under Account settings on My page.",
      },
      {
        q: "How do I cancel a booking?",
        a: "You can cancel from “My bookings” under “Events”. If you cancel at least 2 days before the event, we refund the full amount you paid and return any points you used. If you cancel the day before or on the day, the fee is not refunded, but any points you used are returned.",
      },
      {
        q: "When will I get my refund?",
        a: "We refund to the payment method you used (credit card or PayPay). How long it takes depends on your card issuer or PayPay.",
      },
    ],
  },
  {
    category: "Attending & check-in",
    items: [
      {
        q: "What is check-in?",
        a: "Check-in records that you attended an event. On the day, tap “Check in” in the centre of the bottom menu, between 30 minutes before and 15 minutes after the start. You cannot check in outside this time. Only bookings you check in to count as attended and towards points, badges and ranks.",
      },
      {
        q: "I forgot to check in.",
        a: "You cannot check in later than 15 minutes after the event starts. Please let us know through “Contact us” on My page.",
      },
    ],
  },
  {
    category: "Points, ranks & badges",
    items: [
      {
        q: "How do I earn points?",
        a: "You earn points by attending events (30–100 points each, depending on your rank), inviting friends (200 points), attending every public event in a month (500 points), and collecting monthly badges (100 points for 3, 200 for 5, 300 for 8 and 400 for 10). Points for attending are added when you open the Home screen after the event.",
      },
      {
        q: "Do points expire?",
        a: "No. Points can only be used towards event fees. They cannot be exchanged for cash or other products, or transferred to someone else.",
      },
      {
        q: "How do I move up a rank?",
        a: "There are 8 ranks, from Seed to Ancient Tree. You move up based on how many events you have attended and, for higher ranks, how many friends you invited who went on to attend. Your rank never goes down. See “About ranks” on the Impact screen for the conditions.",
      },
      {
        q: "What are badges?",
        a: "Badges are awarded each month for the events you attend and the friends you invite. They reset every month, and you can see them on the Impact screen.",
      },
    ],
  },
  {
    category: "Inviting friends",
    items: [
      {
        q: "How do I invite a friend?",
        a: "Send your friend your referral code or invite link from the Impact screen. When your friend enters the code at sign-up and checks in to their first event, you both receive 200 points.",
      },
    ],
  },
  {
    category: "Account",
    items: [
      {
        q: "How do I change my name or password?",
        a: "You can change them under Account settings on My page.",
      },
      {
        q: "I forgot my password.",
        a: "On the login screen (in Japanese), tap “パスワードをお忘れの方” (Forgot your password?) and enter your email address. We will send you an email to reset it. If it does not arrive, please check your spam folder.",
      },
      {
        q: "How do I delete my account?",
        a: "Choose “Delete account” on My page. If you have upcoming bookings, please cancel them first. Your account and your points, badges, messages and other data will be deleted and cannot be restored. Any remaining points will be lost.",
      },
      {
        q: "How do I contact Hibi?",
        a: "You can message us through “Contact us” on My page. We will email you when we reply.",
      },
    ],
  },
];

export const FAQ: Record<Lang, FaqGroup[]> = { ja: JA, en: EN };
