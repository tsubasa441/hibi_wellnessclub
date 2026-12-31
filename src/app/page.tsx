export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import Footer from "@/components/Footer";
import HibiLogo from "@/components/site/HibiLogo";
import CityFilm from "@/components/site/CityFilm";
import MonthLine from "@/components/site/MonthLine";
import { getUpcomingEvents } from "@/components/site/getUpcomingEvents";
import { getTodayJst } from "@/lib/date";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";
import { formatEventDay, getEventText, getMonthEvents, type SiteEvent } from "@/lib/siteEvents";
import AccountDeletedToast from "./AccountDeletedToast";

// 検索や共有では日本語（layout.tsx の既定）を使い、英語を選んだ人のタブだけ英語にする
export async function generateMetadata(): Promise<Metadata> {
  return (await getLang()) === "en" ? { title: "Hibi | Fitness community in Fukuoka" } : {};
}

const hasDate = (e: SiteEvent): e is SiteEvent & { date: string } => e.date !== null;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ accountDeleted?: string }>;
}) {
  const accountDeleted = (await searchParams).accountDeleted === "1";
  const lang = await getLang();
  const t = pickText(lang);
  const upcoming = await getUpcomingEvents();
  const dated = upcoming.filter(hasDate);
  const monthEvents = getMonthEvents(upcoming, getTodayJst()).filter(hasDate);
  const next = dated[0];
  const nextText = next && getEventText(next, lang);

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
                    {formatEventDay(next.date, lang).full} {next.time?.split("〜")[0]}
                    <br />
                    {next.name}　{nextText.place}
                  </span>
                </div>
              )}
            </div>
          </section>

          {monthEvents.length > 0 && <MonthLine events={monthEvents} lang={lang} />}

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

          <section className="sec events">
            <h2>{t("直近のイベント", "Upcoming events")}</h2>
            {dated.length > 0 && (
              <ul className="cards">
                {dated.slice(0, 4).map((e) => {
                  const d = formatEventDay(e.date, lang);
                  const { time, place } = getEventText(e, lang);
                  return (
                    <li key={e.id}>
                      <a href={e.url} target="_blank" rel="noopener noreferrer">
                        <small>{d.weekday}</small>
                        <b>{d.day}</b>
                        <strong>{e.name}</strong>
                        <small>
                          {time}
                          <br />
                          {place}
                        </small>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link className="all" href="/community">
              {t("イベントと参加方法を見る", "See events and how to join")}
            </Link>
          </section>

          <section className="sec join">
            <h2>{t("参加について", "How to join")}</h2>
            <div className="how">
              <div>
                <h3>{t("申し込み", "Sign up")}</h3>
                <p>
                  {t(
                    "行きたいイベントの「申し込む」から、フォームに記入してください。支払い方法もフォームでご案内しています。",
                    "Choose an event above and fill in its form. The form also explains how to pay. Forms are in Japanese."
                  )}
                </p>
              </div>
              <div>
                <h3>{t("持ち物", "What to bring")}</h3>
                <p>
                  {t(
                    "動きやすい服装と飲み物をお持ちください。ほかに必要なものは、各フォームに記載しています。",
                    "Wear clothes you can move in and bring a drink. Anything else you need is listed in each form."
                  )}
                </p>
              </div>
              <div>
                <h3>{t("キャンセルと返金", "Cancellations and refunds")}</h3>
                <p>
                  {t(
                    "開催日の2日前までは全額返金します。前日と当日のキャンセルは返金の対象外です。",
                    "Cancel at least two days before the event for a full refund. We cannot refund cancellations made the day before or on the day."
                  )}
                </p>
              </div>
              <div>
                <h3>{t("中止になる場合", "If we cancel")}</h3>
                <p>
                  {t(
                    "天候や講師の都合で変更や中止になることがあります。主催者の都合で中止した場合は、全額返金します。",
                    "Events may change or be cancelled because of the weather or the instructor's schedule. If we cancel an event for our own reasons, you get a full refund."
                  )}
                </p>
              </div>
            </div>
          </section>

          <section className="sec" id="about">
            <div className="two">
              <h2>{t("運営について", "About us")}</h2>
              <table>
                <tbody>
                  <tr>
                    <th scope="row">{t("名称", "Name")}</th>
                    <td>Hibi wellness club</td>
                  </tr>
                  <tr>
                    <th scope="row">{t("運営責任者", "Run by")}</th>
                    <td>{t("中村瞭佑", "Nakamura Ryosuke")}</td>
                  </tr>
                  <tr>
                    <th scope="row">{t("活動内容", "What we do")}</th>
                    <td>{t("福岡での運動イベントの企画・運営", "Plan and run fitness events in Fukuoka")}</td>
                  </tr>
                  <tr>
                    <th scope="row">{t("連絡先", "Contact")}</th>
                    <td>
                      <a href="mailto:hibi.wellnessclub@gmail.com">hibi.wellnessclub@gmail.com</a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </SiteShell>
      {/* site.css の指定が効かないよう、SiteShell の外に置く */}
      <Footer lang={lang} />
    </>
  );
}
