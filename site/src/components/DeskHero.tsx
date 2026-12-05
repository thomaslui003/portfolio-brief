"use client";

import Link from "next/link";
import type { Brief } from "@/lib/briefs";
import {
  fmtDateReadable,
  fmtMoney,
  fmtPct,
  fmtShortDate,
  fmtSignedMoney,
  policyVerbClass,
  signedClass,
} from "@/lib/format";
import {
  POLICY_LIMITS,
  topPositions,
  type HoldingsSnapshot,
} from "@/lib/holdings";

type Props = {
  kicker: string;
  brief: Brief;
  holdings: HoldingsSnapshot;
  isArchive?: boolean;
  prevDate?: string | null;
  nextDate?: string | null;
  onJumpToFilter?: (filter: "watch" | "underwater") => void;
  onJumpToBook?: () => void;
};

export function DeskHero({
  kicker,
  brief,
  holdings,
  isArchive = false,
  prevDate = null,
  nextDate = null,
  onJumpToFilter,
  onJumpToBook,
}: Props) {
  const watch = brief.positionRatings.filter((r) =>
    /watch|review/i.test(r.net),
  ).length;
  const totalNames =
    brief.positionRatings.length || holdings.positions.length;
  const down = holdings.positions.filter((p) => (p.pnlPct ?? 0) < 0).length;
  const top = topPositions(holdings, 3);
  const topW = top.reduce((s, p) => s + (p.weight ?? 0), 0);
  const marksMismatch =
    isArchive && holdings.asOf && holdings.asOf !== brief.date;

  return (
    <section className="hero">
      <div className="hero__topbar">
        <p className="hero__kicker">{kicker}</p>
        {prevDate || nextDate ? (
          <nav className="brief-pager" aria-label="Adjacent briefs">
            {prevDate ? (
              <Link
                href={`/archive/${prevDate}/`}
                className="brief-pager__link"
                title={`Previous brief (${prevDate})`}
              >
                ← {fmtShortDate(prevDate)}
              </Link>
            ) : (
              <span className="brief-pager__link is-disabled">← Earliest</span>
            )}
            {nextDate ? (
              <Link
                href={`/archive/${nextDate}/`}
                className="brief-pager__link"
                title={`Next brief (${nextDate})`}
              >
                {fmtShortDate(nextDate)} →
              </Link>
            ) : (
              <span className="brief-pager__link is-disabled">Latest →</span>
            )}
          </nav>
        ) : null}
      </div>

      <div className="hero__title-row">
        <h1>{fmtDateReadable(brief.date) || brief.title}</h1>
        <span className="hero__iso mono">{brief.date}</span>
      </div>

      <p className="hero__meta">
        {holdings.asOf ? `Marks ${holdings.asOf}` : null}
        {holdings.qtyCostAsOf ? ` · Qty/cost ${holdings.qtyCostAsOf}` : null}
        {brief.valuationBands.length
          ? ` · ${brief.valuationBands.length} valuation bands`
          : null}
      </p>

      {marksMismatch ? (
        <div className="archive-notice" role="note">
          <strong>Historical brief ({brief.date}):</strong> Commentary, tape,
          and ratings reflect this date. Book weights and P&amp;L display the
          latest holdings snapshot ({holdings.asOf}).
        </div>
      ) : null}

      <ul className="hero-chips">
        {brief.bookStance ? (
          <li className="hero-chip">
            <span className="hero-chips__label">Book stance</span>
            <span
              className={`stance-card__verb ${policyVerbClass(brief.bookStance.verb)}`}
            >
              {brief.bookStance.verb}
            </span>
          </li>
        ) : null}

        {holdings.totalMv != null ? (
          <li className="hero-chip">
            <button
              type="button"
              className="hero-chip__btn"
              onClick={onJumpToBook}
              disabled={!onJumpToBook}
              title="Open Book view"
            >
              <span className="hero-chips__label">Portfolio MV</span>
              <span className="hero-chip__row">
                <strong className="mono">{fmtMoney(holdings.totalMv)}</strong>
                {holdings.totalPnlPct != null ? (
                  <span
                    className={`hero-chips__delta mono ${signedClass(holdings.totalPnlPct)}`}
                  >
                    {fmtPct(holdings.totalPnlPct, 1)} (
                    {fmtSignedMoney(holdings.totalPnlDollar)})
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        ) : null}

        <li className="hero-chip">
          <button
            type="button"
            className="hero-chip__btn"
            onClick={() => onJumpToFilter?.("watch")}
            disabled={!onJumpToFilter}
            title="Filter Names to Watch / Review"
          >
            <span className="hero-chips__label">Watch / Review</span>
            <span className="hero-chip__row">
              <strong className="mono">{watch}</strong>
              <span className="hero-chips__hint">of {totalNames} names</span>
            </span>
          </button>
        </li>

        <li className="hero-chip">
          <button
            type="button"
            className="hero-chip__btn"
            onClick={() => onJumpToFilter?.("underwater")}
            disabled={!onJumpToFilter}
            title="Filter Names to Underwater vs cost"
          >
            <span className="hero-chips__label">Underwater</span>
            <span className="hero-chip__row">
              <strong className={`mono ${down > 0 ? "is-down" : ""}`}>
                {down}
              </strong>
              <span className="hero-chips__hint">vs cost basis</span>
            </span>
          </button>
        </li>

        {topW > 0 ? (
          <li className="hero-chip">
            <button
              type="button"
              className="hero-chip__btn"
              onClick={onJumpToBook}
              disabled={!onJumpToBook}
              title={`Top 3 soft max is ${POLICY_LIMITS.topThreeSoft}%`}
            >
              <span className="hero-chips__label">
                Top 3 / {POLICY_LIMITS.topThreeSoft}% soft
              </span>
              <span className="hero-chip__row">
                <strong className="mono">
                  {fmtPct(topW, 1, { signed: false })}
                </strong>
                <span className="hero-chips__hint mono">
                  {top.map((p) => p.ticker).join(" · ")}
                </span>
              </span>
            </button>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
