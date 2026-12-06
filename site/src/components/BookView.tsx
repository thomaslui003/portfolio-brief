"use client";

import { useMemo, useState } from "react";
import {
  clustersFor,
  POLICY_LIMITS,
  underwater,
  type HoldingsSnapshot,
} from "@/lib/holdings";
import {
  fmtMoney,
  fmtPct,
  fmtPrice,
  fmtSignedMoney,
  signedClass,
} from "@/lib/format";
import { ratingToneClass, type PositionRatingRow } from "@/lib/ratingLabels";
import type { ValuationBandRow } from "@/lib/valuationBands";
import { InlineMarkdown } from "./InlineMarkdown";
import { PositionRatingsCard } from "./PositionRatingsCard";
import { ValuationBandsCard } from "./ValuationBandsCard";

type SortKey = "weight" | "pnlPct" | "pnlDollar" | "mv" | "ticker";

type Props = {
  holdings: HoldingsSnapshot;
  ratings: PositionRatingRow[];
  valuationBands: ValuationBandRow[];
  valuationMethod?: string | null;
  health: string[];
  onSelectTicker?: (ticker: string) => void;
};

export function BookView({
  holdings,
  ratings,
  valuationBands,
  valuationMethod,
  health,
  onSelectTicker,
}: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("weight");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [hoveredTicker, setHoveredTicker] = useState<string | null>(null);

  const clusters = clustersFor(holdings);
  const down = underwater(holdings);
  const totalW = holdings.positions.reduce((s, p) => s + (p.weight ?? 0), 0);
  const ratingBy = useMemo(
    () => new Map(ratings.map((r) => [r.ticker, r])),
    [ratings],
  );

  const byWeightDesc = useMemo(
    () => [...holdings.positions].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)),
    [holdings.positions],
  );

  const sortedPositions = useMemo(() => {
    const list = [...holdings.positions];
    const dir = sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sortKey === "ticker") return a.ticker.localeCompare(b.ticker) * dir;
      const av = a[sortKey] ?? -Infinity;
      const bv = b[sortKey] ?? -Infinity;
      return (av - bv) * dir;
    });
    return list;
  }, [holdings.positions, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "ticker" ? "asc" : "desc");
    }
  };

  const sortArrow = (key: SortKey) =>
    sortKey === key ? (sortDir === "desc" ? " ↓" : " ↑") : "";

  return (
    <div className="desk-stack">
      <section className="panel" aria-labelledby="weights-heading">
        <header className="panel__head panel__head--row">
          <div>
            <h2 id="weights-heading">Portfolio positions &amp; weights</h2>
            <p className="panel__meta">
              Yahoo marks {holdings.marksAsOf ?? holdings.asOf ?? "—"}
              {holdings.qtyCostAsOf ? ` · qty/cost ${holdings.qtyCostAsOf}` : ""}
              {holdings.totalMv != null ? ` · MV ${fmtMoney(holdings.totalMv)}` : ""}
              {holdings.totalPnlDollar != null
                ? ` · Unrealized ${fmtSignedMoney(holdings.totalPnlDollar)} (${fmtPct(holdings.totalPnlPct, 1)})`
                : ""}
            </p>
          </div>
          {totalW ? (
            <span className="panel__meta mono">
              Σ weights {fmtPct(totalW, 1, { signed: false })} · Soft max{" "}
              {POLICY_LIMITS.singleNameSoft}% / Hard {POLICY_LIMITS.singleNameHard}%
            </span>
          ) : null}
        </header>

        <div className="weight-bar" role="img" aria-label="Portfolio weights">
          {byWeightDesc.map((p) => {
            const dimmed = hoveredTicker && hoveredTicker !== p.ticker;
            return (
              <button
                key={p.ticker}
                type="button"
                className={`weight-bar__seg weight-bar__seg--${p.ticker.toLowerCase()}${dimmed ? " is-dimmed" : ""}`}
                style={{ flexGrow: p.weight ?? 0, flexBasis: 0 }}
                title={`${p.ticker} (${p.name}): ${fmtPct(p.weight, 1, { signed: false })} · ${fmtMoney(p.mv)}`}
                onMouseEnter={() => setHoveredTicker(p.ticker)}
                onMouseLeave={() => setHoveredTicker(null)}
                onClick={() => onSelectTicker?.(p.ticker)}
              >
                {(p.weight ?? 0) >= 8 ? p.ticker : ""}
              </button>
            );
          })}
        </div>

        <ul className="weight-legend" aria-label="Position weight key">
          {byWeightDesc.map((p) => (
            <li
              key={p.ticker}
              className={hoveredTicker === p.ticker ? "is-hovered" : undefined}
              onMouseEnter={() => setHoveredTicker(p.ticker)}
              onMouseLeave={() => setHoveredTicker(null)}
            >
              <button
                type="button"
                className="weight-legend__btn"
                onClick={() => onSelectTicker?.(p.ticker)}
              >
                <span
                  className={`weight-legend__dot weight-bar__seg--${p.ticker.toLowerCase()}`}
                />
                <span className="mono">{p.ticker}</span>
                <span className="weight-legend__pct mono">
                  {fmtPct(p.weight, 1, { signed: false })}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="holdings-table-wrap">
          <table className="holdings-table">
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort("ticker")}
                  >
                    Ticker{sortArrow("ticker")}
                  </button>
                </th>
                <th>Name</th>
                <th className="num">Price</th>
                <th className="num">Cost</th>
                <th className="num">
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort("weight")}
                  >
                    Weight{sortArrow("weight")}
                  </button>
                </th>
                <th className="num">
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort("pnlPct")}
                  >
                    P&amp;L %{sortArrow("pnlPct")}
                  </button>
                </th>
                <th className="num">
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort("pnlDollar")}
                  >
                    P&amp;L ${sortArrow("pnlDollar")}
                  </button>
                </th>
                <th className="num">
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort("mv")}
                  >
                    MV{sortArrow("mv")}
                  </button>
                </th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {sortedPositions.map((p) => {
                const rating = ratingBy.get(p.ticker);
                const nearSoft =
                  (p.weight ?? 0) >= POLICY_LIMITS.singleNameSoft - 2;
                const overSoft = (p.weight ?? 0) >= POLICY_LIMITS.singleNameSoft;
                return (
                  <tr
                    key={p.ticker}
                    className={
                      hoveredTicker === p.ticker ? "is-row-hover" : undefined
                    }
                    onMouseEnter={() => setHoveredTicker(p.ticker)}
                    onMouseLeave={() => setHoveredTicker(null)}
                  >
                    <td className="ratings-table__ticker">
                      {onSelectTicker ? (
                        <button
                          type="button"
                          className="ticker-link"
                          onClick={() => onSelectTicker(p.ticker)}
                          title={`Inspect ${p.ticker} in Names`}
                        >
                          {p.ticker}
                        </button>
                      ) : (
                        p.ticker
                      )}
                    </td>
                    <td>{p.name}</td>
                    <td className="num mono">{fmtPrice(p.price)}</td>
                    <td className="num mono muted-cell">{fmtPrice(p.cost)}</td>
                    <td className="num mono">
                      <span>{fmtPct(p.weight, 1, { signed: false })}</span>
                      {overSoft ? (
                        <span
                          className="limit-flag is-breach"
                          title={`At/above ${POLICY_LIMITS.singleNameSoft}% soft max`}
                        >
                          soft
                        </span>
                      ) : nearSoft ? (
                        <span
                          className="limit-flag is-near"
                          title={`Approaching ${POLICY_LIMITS.singleNameSoft}% soft max`}
                        >
                          near
                        </span>
                      ) : null}
                    </td>
                    <td className={`num mono ${signedClass(p.pnlPct)}`}>
                      {fmtPct(p.pnlPct)}
                    </td>
                    <td className={`num mono ${signedClass(p.pnlDollar)}`}>
                      {fmtSignedMoney(p.pnlDollar)}
                    </td>
                    <td className="num mono">{fmtMoney(p.mv)}</td>
                    <td>
                      {rating ? (
                        <span
                          className={`rating-pill rating-pill--net ${ratingToneClass(rating.net)}`}
                        >
                          {rating.net}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="clusters-heading">
        <div className="section-caption">
          <h2 id="clusters-heading" className="section-caption__title">
            Risk sleeves &amp; policy bands
          </h2>
          <p className="section-caption__meta">
            Sleeves overlap where a name sits in more than one band (MU in
            Largest lines + Semiconductors; TSLA and SPCX in Largest lines +
            High-beta) · limits from rules.md
          </p>
        </div>
        <div className="cluster-grid">
          {clusters.map((c) => {
            const pctOfLimit =
              c.softLimit != null
                ? Math.min(100, (c.weight / c.softLimit) * 100)
                : null;
            const status =
              c.softLimit == null
                ? "neutral"
                : c.weight >= c.softLimit
                  ? "breach"
                  : c.weight >= c.softLimit * 0.9
                    ? "near"
                    : "ok";

            return (
              <article
                key={c.id}
                className={`cluster-card cluster-card--${status}`}
              >
                <div className="cluster-card__top">
                  <p className="cluster-card__kicker">{c.name}</p>
                  {c.softLimit != null ? (
                    <span className={`cluster-card__limit mono is-${status}`}>
                      / {c.softLimit}% soft
                    </span>
                  ) : (
                    <span className="cluster-card__limit">No cap</span>
                  )}
                </div>
                <p className="cluster-card__w mono">
                  {fmtPct(c.weight, 1, { signed: false })}
                </p>
                {pctOfLimit != null ? (
                  <div
                    className="limit-meter"
                    role="progressbar"
                    aria-valuenow={Math.round(c.weight)}
                    aria-valuemin={0}
                    aria-valuemax={c.softLimit ?? 100}
                    aria-label={`${c.name}: ${c.weight.toFixed(1)}% of ${c.softLimit}% soft limit`}
                  >
                    <div
                      className={`limit-meter__fill is-${status}`}
                      style={{ width: `${pctOfLimit}%` }}
                    />
                  </div>
                ) : null}
                <p className="cluster-card__tickers mono">
                  {c.tickers.join(" · ")}
                </p>
                <p className="cluster-card__note">{c.note}</p>
              </article>
            );
          })}
        </div>
      </section>

      <ValuationBandsCard
        rows={valuationBands}
        method={valuationMethod}
        onSelectTicker={onSelectTicker}
      />

      <div className="book-split">
        <section className="panel" aria-labelledby="uw-heading">
          <header className="panel__head">
            <h2 id="uw-heading">Underwater vs cost</h2>
            <p className="panel__meta">
              Cheap vs cost is not a buy signal — average-down requires the
              Valuation Gate
            </p>
          </header>
          {down.length ? (
            <ul className="uw-list">
              {down.map((p) => (
                <li key={p.ticker}>
                  {onSelectTicker ? (
                    <button
                      type="button"
                      className="ticker-link"
                      onClick={() => onSelectTicker(p.ticker)}
                    >
                      {p.ticker}
                    </button>
                  ) : (
                    <strong className="mono">{p.ticker}</strong>
                  )}
                  <span className="is-down mono">{fmtPct(p.pnlPct)}</span>
                  <span className="uw-list__meta mono">
                    {fmtPrice(p.price)} vs cost {fmtPrice(p.cost)} (
                    {fmtSignedMoney(p.pnlDollar)})
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No names underwater vs cost in the snapshot.</p>
          )}
        </section>

        {health.length ? (
          <section className="panel" aria-labelledby="health-heading">
            <header className="panel__head">
              <h2 id="health-heading">Quant health (from brief)</h2>
              <p className="panel__meta">
                Concentration, rule bands, peer divergences
              </p>
            </header>
            <ul className="rail-list">
              {health.map((h, i) => (
                <li key={i}>
                  <InlineMarkdown text={h} onSelectTicker={onSelectTicker} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <PositionRatingsCard rows={ratings} onSelectTicker={onSelectTicker} />
    </div>
  );
}
