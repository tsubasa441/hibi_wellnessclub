"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import HibiLogo from "@/components/site/HibiLogo";
import LangSwitch from "@/components/site/LangSwitch";
import { pickText, type Lang } from "@/lib/lang";

const NAV_LINKS = [
  { href: "/", label: "About" },
  { href: "/shop", label: "Shop" },
  { href: "/community", label: "Community" },
];

export default function SiteHeader({ lang, showLangSwitch = true }: { lang: Lang; showLangSwitch?: boolean }) {
  const t = pickText(lang);
  const pathname = usePathname();
  const isTop = pathname === "/";
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  const close = () => setOpen(false);

  // トップを見ているときに「/」へのリンクを押したら、一番上へ戻す
  function handleNav(href: string) {
    close();
    if (isTop && href === "/") window.scrollTo({ top: 0 });
  }

  return (
    <header className={open ? "top open" : "top"}>
      <Link className="name" href="/" onClick={() => handleNav("/")}>
        <HibiLogo />
      </Link>
      {showLangSwitch && <LangSwitch lang={lang} />}
      <button
        ref={menuButton}
        type="button"
        className="menu"
        aria-label={open ? t("メニューを閉じる", "Close menu") : t("メニューを開く", "Open menu")}
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen(!open)}
      >
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d={open ? "M5 5l12 12M17 5L5 17" : "M3 8h16M3 14h16"} />
        </svg>
      </button>
      <nav id="site-nav" aria-label={t("メインメニュー", "Main menu")}>
        {NAV_LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} onClick={() => handleNav(l.href)}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
