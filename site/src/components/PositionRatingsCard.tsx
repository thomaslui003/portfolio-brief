"use client";

import {
  RATING_LABELS,
  ratingToneClass,
  type PositionRatingRow,
} from "@/lib/ratingLabels";

type Props = {
  rows: PositionRatingRow[];
  compact?: boolean;
  onSelectTicker?: (ticker: string) => void;
};

/** Dual-lens ratings table. Compact mode shows an inline hoverable scale bar. */
export function PositionRatingsCard({
  rows,
  compact = true,
  onSelectTicker,
}: Props) {
  return (
    <section className="ratings-card" aria-labelledby="ratings-card-heading">
      <div className="ratings-card__head panel__head--row">
        <div>
          <h2 id="ratings-card-heading">Position ratings</h2>
          <p className="ratings-card__meta">
            Quant · Fundamental · Net — decision-support stances, not trade orders
          </p>
        </div>

        {compact ? (
          <div className="ratings-legend ratings-legend--row" aria-label="Rating scale">
            {RATING_LABELS.map((r) => (
              <span
                key={r.id}
                className={`rating-pill ${ratingToneClass(r.id)}`}
                title={r.meaning}
              >
                {r.id}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {!compact ? (
        <div className="ratings-legend" aria-label="Allowed rating labels">
          {RATING_LABELS.map((r) => (
            <div key={r.id} className="ratings-legend__item">
              <span className={`rating-pill ${ratingToneClass(r.id)}`}>{r.id}</span>
              <span className="ratings-legend__meaning">{r.meaning}</span>
            </div>
          ))}
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="ratings-table-wrap">
          <table className="ratings-table">
            <thead>
              <tr>
                <th scope="col">Ticker</th>
                <th scope="col">Quant</th>
                <th scope="col">Fundamental</th>
                <th scope="col">Net</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isSplit =
                  row.quant.toLowerCase() !== row.fundamental.toLowerCase();
                return (
                  <tr
                    key={row.ticker}
                    className={isSplit ? "is-split-row" : undefined}
                  >
                    <td className="ratings-table__ticker">
                      {onSelectTicker ? (
                        <button
                          type="button"
                          className="ticker-link"
                          onClick={() => onSelectTicker(row.ticker)}
                          title={`Inspect ${row.ticker} in Names`}
                        >
                          {row.ticker}
                        </button>
                      ) : (
                        row.ticker
                      )}
                      {isSplit ? (
                        <span
                          className="split-dot"
                          title={`Lens split: Quant ${row.quant} vs Fundamental ${row.fundamental}`}
                        >
                          split
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <span className={`rating-pill ${ratingToneClass(row.quant)}`}>
                        {row.quant}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`rating-pill ${ratingToneClass(row.fundamental)}`}
                      >
                        {row.fundamental}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`rating-pill rating-pill--net ${ratingToneClass(row.net)}`}
                      >
                        {row.net}
                      </span>
                    </td>
                    <td className="ratings-table__note">{row.note || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="ratings-card__empty">
          Rating table appears after the next brief run that includes Position
          ratings (dual lens).
        </p>
      )}
    </section>
  );
}
