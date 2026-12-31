import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import HeroBackground, { type HeroSlide } from "../HeroBackground";
import SiteShell from "@/components/site/SiteShell";
import ProgramCarousel from "../ProgramCarousel";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";

export const metadata: Metadata = { title: "Community | Hibi" };

// 動画・写真を追加すると自動でクロスフェード表示される
// （例: { type: "video", src: "/videos/yoga.mp4" }）。1件のみの場合は
// 切り替わらず、動画ならそのままループ再生され続ける
const HERO_SLIDES: HeroSlide[] = [
  { type: "video", src: "/videos/hibi-top.mp4", poster: "/images/hibi-top-poster.jpg" },
];

// 2026-12-30、依頼者の指定で、12/26 までのトップページの形（動画・紹介文・Program）に戻した
export default async function CommunityPage() {
  const lang = await getLang();
  const t = pickText(lang);

  return (
    // 背景はヘッダー・フッターと同じ nav-bg（依頼者の指定、2026-10-12）
    <div lang={lang} className="bg-nav-bg min-h-svh">
    {/* site.css の余白のリセットが本文に効かないよう、SiteShell はメニューだけに使う */}
    <SiteShell>{null}</SiteShell>
    <main className="isolate min-h-[calc(100svh+1.5rem)] px-4 sm:px-6 pt-[60px] min-[821px]:pt-[72px] pb-16">
      {/* ロゴはメニューにあるため置かず、その分だけ動画を高くしている（2026-12-30、依頼者の指定） */}
      <section className="relative mx-auto max-w-5xl mt-4 sm:mt-6 h-[calc(30svh+84px)] sm:h-[calc(38svh+100px)] min-h-[304px] max-h-[480px] rounded-2xl overflow-hidden">
        <HeroBackground slides={HERO_SLIDES} />
        <div className="absolute inset-0 bg-black/30" />

        {/* 見出しは残りの高さの中央、ボタンは動画枠の下端から一定の位置に置く（依頼者の指定、2026-10-21） */}
        <div className="relative z-10 h-full flex flex-col items-center px-6 pb-6 sm:pb-10 text-center">
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <h1 className="font-bebas text-[30px] sm:text-[52px] text-white leading-none tracking-[0.04em] uppercase drop-shadow-lg animate-fade-up animate-delay-200">
              The city is your studio.
            </h1>
            <p className="-mt-1 font-zenkaku text-xs sm:text-sm text-white/90 tracking-[0.15em] whitespace-nowrap drop-shadow animate-fade-up animate-delay-300">
              {t("この街ごと、スタジオに変える", "We turn the whole city into a studio")}
            </p>
          </div>
          <Link
            href="/login"
            className="shrink-0 inline-flex items-center gap-2 whitespace-nowrap bg-white/95 text-ink-700 font-dm font-semibold text-base min-h-14 px-9 py-3.5 rounded-full tracking-wide transition hover:bg-white hover:-translate-y-0.5 animate-fade-up animate-delay-500"
          >
            {t("イベントご参加の方はこちら", "Join our events")}
            <span aria-hidden="true" className="text-xl leading-none font-normal -mr-1">→</span>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-2xl mt-14 sm:mt-20 text-center">
        <h2 className="font-zenkaku text-lg sm:text-2xl font-bold text-logo leading-snug tracking-wide">
          {t("なんでもない日々が輝きだす", "Ordinary days begin to shine")}
        </h2>
        {/* 日本語表示では英訳を添える。英語表示では本文が英語になるため出さない */}
        {lang === "ja" && (
          <p lang="en" className="font-dm text-sm sm:text-base text-ink-400 tracking-wide mt-2">
            Ordinary days begin to shine.
          </p>
        )}
        <p className="font-zenkaku text-sm sm:text-base text-ink-500 leading-loose mt-8">
          {t("からだを動かし、気の合う仲間と出会い、", "Move your body, meet people you click with,")}
          <br />
          {t("毎日に新しい彩りが生まれる。", "and find new color in every day.")}
          <br />
          {t(
            "運動からはじまる、大人のウェルネスコミュニティ。",
            <>
              A wellness community for grown-ups,
              <br className="sm:hidden" /> beginning with movement.
            </>
          )}
        </p>
        {lang === "ja" && (
          <p lang="en" className="font-dm text-xs sm:text-sm text-ink-300 leading-relaxed mt-4">
            Move your body, meet people you click with,
            <br />
            and find new color in every day.
            <br />
            A wellness community for grown-ups,
            <br className="sm:hidden" /> beginning with movement.
          </p>
        )}
      </section>

      <section className="mx-auto max-w-5xl mt-16 sm:mt-24">
        <h2 className="text-center mb-8 font-bebas uppercase text-[34px] sm:text-[40px] leading-none tracking-[0.04em] text-logo">
          Program
        </h2>
        <ProgramCarousel lang={lang} />
      </section>
    </main>
    <Footer lang={lang} />
    </div>
  );
}
