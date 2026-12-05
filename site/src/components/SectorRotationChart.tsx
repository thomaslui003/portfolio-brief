"use client";

import { useState } from "react";
import type { SectorTapeRow } from "@/lib/sectorTape";

const BOOK_SLEEVE_BY_ETF: Record<string, string> = {
  XLV: "UNH",
  XLP: "COST · PG · HSY",
  XLI: "ODFL",
  XLRE: "LEN",
  XLY: "TSLA",
  XLK: "TSLA / risk",
};

type Props = {
  rows: SectorTapeRow[];
  asOf?: string;
  /** When embedded inside SectorRotationPanel, omit outer card border & heading. */
  embedded?: boolean;
};

/** Horizontal diverging bar chart for sector SPDR 1D (and optional ~5D) moves. */
export function SectorRotationChart({ rows, asOf, embedded = false }: Props) {
  const [sortBy, setSortBy] = useState<"1d" | "5d">("1d");

  if (!rows.length) return null;

  const hasFive = rows.some((r) => r.fivePct != null);
  const maxAbs = Math.max(
    0.5,
    ...rows.flatMap((r) => [
      Math.abs(r.dayPct),
      r.fivePct != null ? Math.abs(r.fivePct) : 0,
    ]),
  );

  const sorted = [...rows].sort((a, b) => {
    if (sortBy === "5d" && hasFive) {
      return (b.fivePct ?? -999) - (a.fivePct ?? -999);
    }
    return b.dayPct - a.dayPct;
  });

  const inner = (
    <>
      <div className="rotation__bar-controls">
        <div className="rotation__legend" aria-hidden="true">
          <span>
            <span className="rotation__swatch rotation__swatch--up" /> 1D gain
          </span>
          <span>
            <span className="rotation__swatch rotation__swatch--down" /> 1D loss
          </span>
          {hasFive ? (
            <span>
              <span className="rotation__swatch rotation__swatch--five" /> ~5D move
            </span>
          ) : null}
          <span className="rotation__legend-book">· Book sleeves tagged</span>
        </div>

        {hasFive ? (
          <div className="sort-pill-group" role="group" aria-label="Sort sectors by">
            <button
              type="button"
              className={`sort-pill${sortBy === "1d" ? " is-active" : ""}`}
              onClick={() => setSortBy("1d")}
            >
              Sort 1D
            </button>
            <button
              type="button"
              className={`sort-pill${sortBy === "5d" ? " is-active" : ""}`}
              onClick={() => setSortBy("5d")}
            >
              Sort ~5D
            </button>
          </div>
        ) : null}
      </div>

      <ul className="rotation__list">
        {sorted.map((row) => {
          const dayW = (Math.abs(row.dayPct) / maxAbs) * 50;
          const fiveW =
            row.fivePct != null ? (Math.abs(row.fivePct) / maxAbs) * 50 : 0;
          const dayPos = row.dayPct >= 0;
          const fivePos = (row.fivePct ?? 0) >= 0;
          const sleeve = BOOK_SLEEVE_BY_ETF[row.etf];

          return (
            <li
              key={row.etf}
              className={`rotation__row${sleeve ? " is-book-sleeve" : ""}`}
            >
              <div className="rotation__label">
                <div className="rotation__etf-line">
                  <span className="rotation__etf mono">{row.etf}</span>
                  {sleeve ? (
                    <span className="sleeve-tag" title={`Maps to book sleeve: ${sleeve}`}>
                      {sleeve}
                    </span>
                  ) : null}
                </div>
                <span className="rotation__sector">{row.sector}</span>
              </div>
              <div
                className="rotation__track"
                role="img"
                aria-label={`${row.etf} ${row.sector}: ${fmt(row.dayPct)} percent 1 day${row.fivePct != null ? `, ${fmt(row.fivePct)} percent 5 day` : ""}`}
              >
                <div className="rotation__zero" />
                <div
                  className={`rotation__bar rotation__bar--day ${dayPos ? "is-up" : "is-down"}`}
                  style={
                    dayPos
                      ? { left: "50%", width: `${dayW}%` }
                      : { right: "50%", width: `${dayW}%` }
                  }
                />
                {row.fivePct != null ? (
                  <div
                    className={`rotation__bar rotation__bar--five ${fivePos ? "is-up" : "is-down"}`}
                    style={
                      fivePos
                        ? { left: "50%", width: `${fiveW}%` }
                        : { right: "50%", width: `${fiveW}%` }
                    }
                  />
                ) : null}
              </div>
              <div className="rotation__vals mono">
                <span className={dayPos ? "is-up" : "is-down"}>
                  {fmt(row.dayPct)}%
                </span>
                {row.fivePct != null ? (
                  <span
                    className={`rotation__fiveval ${fivePos ? "is-up" : "is-down"}`}
                  >
                    {fmt(row.fivePct)}%
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );

  if (embedded) return inner;

  return (
    <section className="rotation" aria-labelledby="rotation-heading">
      <div className="rotation__head">
        <h2 id="rotation-heading">Sector rotation</h2>
        <p className="rotation__meta">
          SPDR Select Sector · 1D{hasFive ? " vs ~5D" : ""}
          {asOf ? ` · as of ${asOf}` : ""} · price leadership (not fund flows)
        </p>
      </div>
      {inner}
    </section>
  );
}

function fmt(n: number): string {
  return `${n > 0 ? "+" : ""}${n.toFixed(2)}`;
}
