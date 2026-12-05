"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteHeader({ active }: { active: "latest" | "archive" }) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <div className="brand-block">
          <Link href="/" className="brand">
            <span className="brand__mark" aria-hidden="true" />
            Portfolio Brief
          </Link>
          <p className="brand-tag">Dual-analyst research desk</p>
        </div>
        <div className="header-actions">
          <nav className="nav" aria-label="Primary">
            <Link href="/" className={active === "latest" ? "is-active" : undefined}>
              Latest
            </Link>
            <Link
              href="/archive/"
              className={active === "archive" ? "is-active" : undefined}
            >
              Archive
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__rule" />
      <div className="site-footer__inner">
        <p>
          Confidential research support · Not investment advice · Verify all prices,
          filings, and news before acting
        </p>
        <p className="site-footer__keys" aria-hidden="true">
          Shortcuts: <kbd>1</kbd>–<kbd>5</kbd> views
        </p>
      </div>
    </footer>
  );
}
