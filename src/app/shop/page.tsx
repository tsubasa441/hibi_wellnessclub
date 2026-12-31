import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import Footer from "@/components/Footer";
import { getLang } from "@/lib/getLang";
import { pickText } from "@/lib/lang";

export const metadata: Metadata = { title: "Shop | Hibi" };

export default async function ShopPage() {
  const lang = await getLang();
  const t = pickText(lang);
  return (
    <>
      <SiteShell>
        <main className="page">
          <section className="sec shophero">
            <h1>Shop</h1>
            <p>
              {t(
                "準備中です。取り扱う商品と購入方法が決まりしだい、このページでご案内します。",
                "Coming soon. We will post details here once we decide what to sell and how to buy it."
              )}
            </p>
          </section>
          <section className="sec">
            <div className="two">
              <h2>
                {t(
                  <>
                    <span>先に、街で</span>
                    <span>会いましょう。</span>
                  </>,
                  "Until then, see you in the city."
                )}
              </h2>
              <div>
                <p>
                  {t(
                    "福岡で開いている運動のコミュニティ、Hibi wellness club のイベントを受け付けています。",
                    "Sign-ups are open for events by Hibi wellness club, a fitness community in Fukuoka."
                  )}
                </p>
                <Link className="all" href="/community">
                  {t("イベントと参加方法を見る", "See events and how to join")}
                </Link>
              </div>
            </div>
          </section>
        </main>
      </SiteShell>
      {/* site.css の指定が効かないよう、SiteShell の外に置く */}
      <Footer lang={lang} />
    </>
  );
}
