"use client";

import { bandToneClass, type ValuationBandRow } from "@/lib/valuationBands";

type Props = {
  rows: ValuationBandRow[];
  method?: string | null;
  onSelectTicker?: (ticker: string) => void;
};

export function ValuationBandsCard({ rows, method, onSelectTicker }: Props) {
  if (!rows.length) return null;

  return (
    <section className="panel" aria-labelledby="val-bands-heading">
      <header className="panel__head panel__head--row">
        <div>
          <h2 id="val-bands-heading">Valuation bands</h2>
          <p className="panel__meta">
            House metric: forward P/S vs own history · P/E filter required for Average-down Gate
          </p>
        </div>
        <div className="val-legend" aria-label="Band key">
          <span className="band-pill is-band-low">Low &lt;25%</span>
          <span className="band-pill is-band-mid">Mid 25–75%</span>
          <span className="band-pill is-band-high">High &gt;75%</span>
        </div>
      </header>

      <div className="holdings-table-wrap">
        <table className="holdings-table val-table">
          <thead>
            <tr>
              <th scope="col">Ticker</th>
              <th scope="col" className="num">Fwd P/S</th>
              <th scope="col" className="val-table__range-col">Range (min → max)</th>
              <th scope="col">P/S band</th>
              <th scope="col" className="num">Fwd P/E</th>
              <th scope="col">P/E band</th>
              <th scope="col">Avg-down Gate</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.ticker}>
                <td className="ratings-table__ticker">
                  {onSelectTicker ? (
                    <button
                      type="button"
                      className="ticker-link"
                      onClick={() => onSelectTicker(row.ticker)}
                      title={`View ${row.ticker} card in Names`}
                    >
                      {row.ticker}
                    </button>
                  ) : (
                    row.ticker
                  )}
                </td>
                <td className="num mono">
                  {row.fwdPs != null ? `${row.fwdPs.toFixed(2)}x` : "n/a"}
                </td>
                <td className="val-table__range-cell">
                  {row.psPosPct != null && row.psMin != null && row.psMax != null ? (
                    <div
                      className="ps-gauge"
                      title={`Spot ${row.fwdPs?.toFixed(2)}x · Range ${row.psMin.toFixed(2)}x – ${row.psMax.toFixed(2)}x`}
                    >
                      <span className="ps-gauge__bound">{row.psMin.toFixed(2)}</span>
                      <div className="ps-gauge__track" role="img" aria-label={`${row.ticker} forward P/S ${row.fwdPs}x within ${row.psMin} to ${row.psMax}`}>
                        <span className="ps-gauge__zone ps-gauge__zone--low" />
                        <span className="ps-gauge__zone ps-gauge__zone--high" />
                        <span
                          className={`ps-gauge__dot ${bandToneClass(row.psBand)}${row.belowMin ? " is-below" : ""}`}
                          style={{ left: `${row.psPosPct}%` }}
                        />
                      </div>
                      <span className="ps-gauge__bound">{row.psMax.toFixed(2)}</span>
                    </div>
                  ) : (
                    <span className="muted-dash">Theme relative only</span>
                  )}
                </td>
                <td>
                  <span className={`band-pill ${bandToneClass(row.psBand)}`}>
                    {row.psBand}
                  </span>
                </td>
                <td className="num mono">
                  {row.fwdPe != null ? `${row.fwdPe.toFixed(1)}x` : "n/a"}
                </td>
                <td>
                  <span className={`band-pill ${bandToneClass(row.peBand)}`}>
                    {row.peBand}
                  </span>
                </td>
                <td>
                  <span className={`gate-pill is-gate-${row.gateStatus}`}>
                    {row.gate}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {method ? <p className="panel__footnote">{method}</p> : null}
    </section>
  );
}
