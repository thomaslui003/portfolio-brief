"use client";

import { useEffect, useMemo, useState } from "react";
import type { Holding } from "@/lib/holdings";
import { POLICY_LIMITS } from "@/lib/holdings";
import {
  fmtPct,
  fmtPrice,
  fmtSignedMoney,
  signedClass,
} from "@/lib/format";
import type { PositionNote } from "@/lib/positionNotes";
import type { PremarketTapeRow } from "@/lib/premarketTape";
import { ratingToneClass, type PositionRatingRow } from "@/lib/ratingLabels";
import { bandToneClass, type ValuationBandRow } from "@/lib/valuationBands";
import { InlineMarkdown } from "./InlineMarkdown";

export type NamesFilter = "all" | "watch" | "hold" | "underwater" | "updated";
type NamesSort = "weight" | "pnl" | "rating" | "ticker";

const RATING_PRIORITY: Record<string, number> = {
  review: 5,
  trim: 4,
  watch: 3,
  add: 2,
  hold: 1,
};

type Props = {
  positions: Holding[];
  ratings: PositionRatingRow[];
  notes: PositionNote[];
  valuationBands: ValuationBandRow[];
  premarketTape: PremarketTapeRow[];
  initialFilter?: NamesFilter;
  focusTicker?: string | null;
  onClearFocus?: () => void;
};

export function NamesView({
  positions,
  ratings,
  notes,
  valuationBands,
  premarketTape,
  initialFilter = "all",
  focusTicker = null,
  onClearFocus,
}: Props) {
  const [filter, setFilter] = useState<NamesFilter>(initialFilter);
  const [sortBy, setSortBy] = useState<NamesSort>("weight");

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    if (!focusTicker) return;
    setFilter("all");
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`name-card-${focusTicker}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 60);
    const clearTimer = window.setTimeout(() => {
      onClearFocus?.();
    }, 2400);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clearTimer);
    };
  }, [focusTicker, onClearFocus]);

  const ratingBy = useMemo(
    () => new Map(ratings.map((r) => [r.ticker, r])),
    [ratings],
  );
  const noteBy = useMemo(
    () =>
      new Map(
        notes
          .filter((n) => n.ticker)
          .map((n) => [n.ticker as string, n]),
      ),
    [notes],
  );
  const valBy = useMemo(
    () => new Map(valuationBands.map((v) => [v.ticker, v])),
    [valuationBands],
  );
  const tapeBy = useMemo(
    () =>
      new Map(
        premarketTape
          .filter((r) => r.kind === "holding")
          .map((r) => [r.symbol, r]),
      ),
    [premarketTape],
  );
  const groupedQuiet = notes.find(
    (n) => /no material/i.test(n.heading) || /no material/i.test(n.body),
  );

  const allTickers = useMemo(
    () =>
      positions.length
        ? positions.map((p) => p.ticker)
        : ratings.map((r) => r.ticker),
    [positions, ratings],
  );

  const counts = useMemo(() => {
    let watch = 0;
    let hold = 0;
    let uw = 0;
    let updated = 0;
    for (const t of allTickers) {
      const pos = positions.find((p) => p.ticker === t);
      const r = ratingBy.get(t);
      if (r && /watch|review/i.test(r.net)) watch++;
      if (r && /hold/i.test(r.net)) hold++;
      if ((pos?.pnlPct ?? 0) < 0) uw++;
      if (noteBy.has(t)) updated++;
    }
    return { all: allTickers.length, watch, hold, underwater: uw, updated };
  }, [allTickers, positions, ratingBy, noteBy]);

  const visibleTickers = useMemo(() => {
    const filtered = allTickers.filter((t) => {
      const pos = positions.find((p) => p.ticker === t);
      const r = ratingBy.get(t);
      if (filter === "watch") return Boolean(r && /watch|review/i.test(r.net));
      if (filter === "hold") return Boolean(r && /hold/i.test(r.net));
      if (filter === "underwater") return (pos?.pnlPct ?? 0) < 0;
      if (filter === "updated") return noteBy.has(t);
      return true;
    });

    return [...filtered].sort((a, b) => {
      const pa = positions.find((p) => p.ticker === a);
      const pb = positions.find((p) => p.ticker === b);
      if (sortBy === "weight") return (pb?.weight ?? 0) - (pa?.weight ?? 0);
      if (sortBy === "pnl") return (pa?.pnlPct ?? 0) - (pb?.pnlPct ?? 0);
      if (sortBy === "rating") {
        const ra = RATING_PRIORITY[(ratingBy.get(a)?.net ?? "").toLowerCase()] ?? 0;
        const rb = RATING_PRIORITY[(ratingBy.get(b)?.net ?? "").toLowerCase()] ?? 0;
        if (rb !== ra) return rb - ra;
        return (pb?.weight ?? 0) - (pa?.weight ?? 0);
      }
      return a.localeCompare(b);
    });
  }, [allTickers, positions, ratingBy, noteBy, filter, sortBy]);

  return (
    <div className="desk-stack">
      <div className="names-toolbar panel">
        <div className="filter-bar" role="group" aria-label="Filter holdings">
          {(
            [
              ["all", "All", counts.all],
              ["watch", "Watch / Review", counts.watch],
              ["hold", "Hold", counts.hold],
              ["underwater", "Underwater", counts.underwater],
              ["updated", "Updated today", counts.updated],
            ] as const
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              className={`filter-chip${filter === id ? " is-active" : ""}`}
              onClick={() => setFilter(id)}
            >
              {label} <span className="filter-chip__count">{count}</span>
            </button>
          ))}
        </div>

        <label className="sort-select">
          <span>Sort</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as NamesSort)}
          >
            <option value="weight">Weight (high → low)</option>
            <option value="rating">Urgency (Review → Hold)</option>
            <option value="pnl">P&amp;L % (worst → best)</option>
            <option value="ticker">Ticker (A → Z)</option>
          </select>
        </label>
      </div>

      {visibleTickers.length === 0 ? (
        <section className="panel">
          <p className="empty">No holdings match this filter.</p>
        </section>
      ) : (
        <div className="names-grid">
          {visibleTickers.map((ticker) => {
            const pos = positions.find((p) => p.ticker === ticker);
            const rating = ratingBy.get(ticker);
            const note = noteBy.get(ticker);
            const val = valBy.get(ticker);
            const tape = tapeBy.get(ticker);
            const isSplit =
              rating &&
              rating.quant.toLowerCase() !== rating.fundamental.toLowerCase();
            const netTone = rating ? ratingToneClass(rating.net) : "";
            const isFocused = focusTicker === ticker;
            const nearSoft =
              (pos?.weight ?? 0) >= POLICY_LIMITS.singleNameSoft - 2;

            return (
              <article
                key={ticker}
                id={`name-card-${ticker}`}
                className={`name-card name-card--${netTone}${isFocused ? " is-highlighted" : ""}`}
              >
                <header className="name-card__head">
                  <div>
                    <div className="name-card__title-row">
                      <h2 className="mono">{ticker}</h2>
                      {tape ? (
                        <span
                          className={`tape-chip mono ${signedClass(tape.premarketPct)}`}
                          title="Session / premarket % from today's tape"
                        >
                          {tape.premarketPct > 0 ? "+" : ""}
                          {tape.premarketPct.toFixed(2)}%
                        </span>
                      ) : null}
                      {note ? (
                        <span className="fresh-dot" title="Fresh position note today">
                          Updated
                        </span>
                      ) : null}
                    </div>
                    <p className="name-card__name">{pos?.name ?? ticker}</p>
                  </div>
                  {rating ? (
                    <span
                      className={`rating-pill rating-pill--net ${netTone}`}
                      title={`Net stance: ${rating.net}`}
                    >
                      {rating.net}
                    </span>
                  ) : null}
                </header>

                <dl className="name-card__stats">
                  <div>
                    <dt>Weight</dt>
                    <dd className="mono">
                      {fmtPct(pos?.weight ?? null, 1, { signed: false })}
                      {nearSoft ? (
                        <span
                          className="limit-flag is-near"
                          title={`Near ${POLICY_LIMITS.singleNameSoft}% soft max`}
                        >
                          soft
                        </span>
                      ) : null}
                    </dd>
                  </div>
                  <div>
                    <dt>Price / Cost</dt>
                    <dd className="mono">
                      {fmtPrice(pos?.price)}{" "}
                      <span className="name-card__sub">/ {fmtPrice(pos?.cost)}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>P&amp;L vs cost</dt>
                    <dd className={`mono ${signedClass(pos?.pnlPct ?? null)}`}>
                      {fmtPct(pos?.pnlPct ?? null)}
                      {pos?.pnlDollar != null ? (
                        <span className="name-card__sub">
                          {" "}
                          ({fmtSignedMoney(pos.pnlDollar)})
                        </span>
                      ) : null}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      Q / F{" "}
                      {isSplit ? (
                        <span className="split-dot" title="Quant vs Fundamental split">
                          split
                        </span>
                      ) : null}
                    </dt>
                    <dd>
                      {rating?.quant ?? "—"} / {rating?.fundamental ?? "—"}
                    </dd>
                  </div>
                </dl>

                {val ? (
                  <div className="name-card__val">
                    <div className="name-card__val-item">
                      <span className="name-card__val-k">Fwd P/S</span>
                      <span className="mono">
                        {val.fwdPs != null ? `${val.fwdPs.toFixed(2)}x` : "n/a"}
                      </span>
                      <span className={`band-pill ${bandToneClass(val.psBand)}`}>
                        {val.psBand}
                      </span>
                    </div>
                    <div className="name-card__val-item">
                      <span className="name-card__val-k">Fwd P/E</span>
                      <span className="mono">
                        {val.fwdPe != null ? `${val.fwdPe.toFixed(1)}x` : "n/a"}
                      </span>
                      <span className={`band-pill ${bandToneClass(val.peBand)}`}>
                        {val.peBand}
                      </span>
                    </div>
                    <span className={`gate-pill is-gate-${val.gateStatus}`}>
                      Gate: {val.gate}
                    </span>
                  </div>
                ) : null}

                {rating?.note ? (
                  <p className="name-card__today">{rating.note}</p>
                ) : null}

                {pos?.thesis ? (
                  <p className="name-card__thesis">
                    <span>Thesis</span> {pos.thesis}
                  </p>
                ) : null}

                {pos?.kill ? (
                  <p className="name-card__kill">
                    <span>Kill if</span> {pos.kill}
                  </p>
                ) : null}

                {note ? (
                  <div className="name-card__note">
                    <p className="name-card__note-head">{note.heading}</p>
                    <p className="name-card__note-body">
                      <InlineMarkdown text={note.body} />
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {groupedQuiet && !groupedQuiet.ticker && filter === "all" ? (
        <p className="quiet-line">
          <strong>No material update:</strong>{" "}
          <InlineMarkdown text={groupedQuiet.body || groupedQuiet.heading} />
        </p>
      ) : null}
    </div>
  );
}
