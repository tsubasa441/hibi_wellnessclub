import { Archivo, IBM_Plex_Sans_JP } from "next/font/google";
import { getLang } from "@/lib/getLang";
import SiteHeader from "@/components/site/SiteHeader";
import "./site.css";

const archivo = Archivo({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-archivo", display: "swap" });
const plexJp = IBM_Plex_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-jp",
  display: "swap",
  preload: false,
});

// jaOnly は日本語しか無いページ用。言語の切り替えを出さない
export default async function SiteShell({ children, jaOnly = false }: { children: React.ReactNode; jaOnly?: boolean }) {
  const lang = jaOnly ? "ja" : await getLang();
  return (
    <div lang={lang} className={`${archivo.variable} ${plexJp.variable} site`}>
      <SiteHeader lang={lang} showLangSwitch={!jaOnly} />
      {children}
    </div>
  );
}
