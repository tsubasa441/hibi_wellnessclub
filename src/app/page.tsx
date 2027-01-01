export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import Footer from "@/components/Footer";
import HibiLogo from "@/components/site/HibiLogo";
import CityFilm from "@/components/site/CityFilm";
import MonthLine from "@/components/site/MonthLine";
import PhotoAlbums from "@/components/site/PhotoAlbums";
import { getSiteSchedule } from "@/components/site/getSiteSchedule";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import { getMapTheme } from "@/lib/mapTheme";
import { formatEventDay } from "@/lib/siteEvents";
import AccountDeletedToast from "./AccountDeletedToast";

// 検索や共有では日本語（layout.tsx の既定）を使い、英語を選んだ人のタブだけ英語にする
export async function generateMetadata(): Promise<Metadata> {
  return (await getLang()) === "en" ? { title: "Hibi | Wellness community in Fukuoka" } : {};
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ accountDeleted?: string; map?: string }>;
}) {
  const params = await searchParams;
  const accountDeleted = params.accountDeleted === "1";
  // 翌週の配色も先に見られるよう、本番以外では ?map=day / ?map=night で選べる
  const picked = process.env.VERCEL_ENV !== "production" && (params.map === "day" || params.map === "night") ? params.map : null;
  const theme = picked ?? getMapTheme(new Date());
  const lang = await getLang();
  const t = pickText(lang);
  const { next, month, isThisMonth } = await getSiteSchedule();

  return (
    <>
      {accountDeleted && <AccountDeletedToast lang={lang} />}
      <SiteShell>
        <main>
          <section className="hero">
            <CityFilm />
            <p className="mark" lang="en">
              <span>
                <span className="word"><span>The</span></span> <span className="word"><span>City</span></span> <br className="sp" />
                <span className="word"><span>Is</span></span> <br className="pc" />
                <span className="word"><span>Your</span></span> <br className="sp" />
                <span className="word"><span>Studio.</span></span>
              </span>
            </p>
            <div className="in">
              <h1>
                {t(
                  <>
                    <span>この街ごと、</span>
                    <span>スタジオに変える</span>
                  </>,
                  "We turn the whole city into a studio"
                )}
              </h1>
              {next && (
                <div className="side">
                  <span>
                    {t("次の開催　", "Next: ")}
                    {formatEventDay(next.date, lang).full} {next.startTime}
                    <br />
                    {next.name}　{next.place}
                  </span>
                </div>
              )}
            </div>
          </section>

          {month.length > 0 && <MonthLine events={month} isThisMonth={isThisMonth} theme={theme} lang={lang} />}

          <section className="sec group" id="community">
            <div className="lockup">
              <HibiLogo />
              <p lang="en">wellness club</p>
            </div>
            <p>{t("Hibi は、福岡を拠点とする大人のウェルネスコミュニティです。", "Hibi is a wellness community for adults, based in Fukuoka.")}</p>
            <p>
              {t("ランニング、ヨガ、ボクシング、トレーニング、ピラティス。", "Running, yoga, boxing, training and Pilates.")}
              <br />
              {t("そして、土に触れる農業。", "And farming, with our hands in the soil.")}
              <span>
                {t("からだを動かし、気の合う仲間と出会い、自分と向き合う。", "Move your body, meet people you click with, and take time to face yourself.")}
              </span>
            </p>
            <p>
              {t("何歳からでも、性別を問わず、", "Start at any age, whatever your gender.")}
              <br />
              {t(
                "毎日に新しい彩りを加えたいと思う方々を支える場所を目指しています。",
                "We aim to be a place that supports everyone who wants to add new color to their days."
              )}
            </p>
          </section>

          <section className="sec join">
            <h2>{t("ご参加の流れ", "How to join")}</h2>
            <ol className="how">
              <li>
                <h3>{t("1. 会員登録", "1. Create an account")}</h3>
                <p>
                  {t(
                    "COMMUNITYページの「イベントご参加の方はこちら」から会員登録を行い、ご自身のアカウントを作成してください。",
                    "Go to “Join our events” on the Community page and sign up for your own account. The account pages are in Japanese."
                  )}
                </p>
              </li>
              <li>
                <h3>{t("2. イベントの予約", "2. Book an event")}</h3>
                <p>
                  {t(
                    "アカウント内の予約ページで、参加したいイベントを選んで予約してください。",
                    "On the booking page in your account, choose the event you want to join and book it."
                  )}
                </p>
              </li>
              <li>
                <h3>{t("3. お支払い", "3. Pay")}</h3>
                <p>
                  {t(
                    "お支払いの完了をもって、予約確定となります。",
                    "Your booking is confirmed once your payment is complete."
                  )}
                  <br />
                  {t("※お支払いがお済みでない場合、予約は完了しませんのでご注意ください。", "Please note that your booking is not complete until you have paid.")}
                </p>
              </li>
              <li>
                <h3>{t("4. 当日のチェックイン", "4. Check in on the day")}</h3>
                <p>
                  {t(
                    "イベント当日は「チェックイン」からお手続きのうえ、チェックイン完了の画面をスタッフにご提示ください。確認後、イベントにご参加いただけます。",
                    "On the day of the event, check in from “チェックイン” (Check-in) in your account and show the completed screen to our staff. Once they have confirmed it, you can join the event."
                  )}
                </p>
              </li>
            </ol>
            <Link className="more" href="/community">
              {t("詳細はこちら", "More details")}
            </Link>
          </section>

          <PhotoAlbums lang={lang} />
        </main>
      </SiteShell>
      {/* site.css の指定が効かないよう、SiteShell の外に置く */}
      <Footer lang={lang} />
    </>
  );
}
