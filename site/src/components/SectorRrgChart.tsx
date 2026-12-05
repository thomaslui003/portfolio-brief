"use client";

import { useMemo, useState } from "react";
import { fmtShortDate } from "@/lib/format";
import type {
  RrgPoint,
  RrgQuadrant,
  RrgSeriesItem,
  RrgSnapshot,
} from "@/lib/rrg";

type Props = {
  rrg: RrgSnapshot;
  onSelectTicker?: (ticker: string) => void;
};

type Cadence = "weekly" | "daily";
type Scope = "book" | "all";
type TailLen = 4 | 6 | 8;

const QUADRANT_META: Record<
  RrgQuadrant,
  { label: string; short: string; order: number }
> = {
  leading: { label: "Leading", short: "Lead", order: 0 },
  improving: { label: "Improving", short: "Impr", order: 1 },
  weakening: { label: "Weakening", short: "Weak", order: 2 },
  lagging: { label: "Lagging", short: "Lag", order: 3 },
};

const VB_W = 640;
const VB_H = 440;
const PAD = { top: 28, right: 28, bottom: 38, left: 46 };
const PLOT_W = VB_W - PAD.left - PAD.right;
const PLOT_H = VB_H - PAD.top - PAD.bottom;

/** Build a smooth Catmull-Rom cubic Bezier SVG path through points. */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

type PlottedItem = {
  item: RrgSeriesItem;
  pts: { x: number; y: number; raw: RrgPoint }[];
  head: { x: number; y: number };
  labelX: number;
  labelY: number;
  angleDeg: number;
};

export function SectorRrgChart({ rrg, onSelectTicker }: Props) {
  const defaultCadence: Cadence = rrg.weekly ? "weekly" : "daily";
  const [cadence, setCadence] = useState<Cadence>(defaultCadence);
  const [scope, setScope] = useState<Scope>("book");
  const [tailLen, setTailLen] = useState<TailLen>(6);
  const [hoveredEtf, setHoveredEtf] = useState<string | null>(null);
  const [pinnedEtf, setPinnedEtf] = useState<string | null>(null);

  const activeFrame =
    cadence === "weekly" ? (rrg.weekly ?? rrg.daily) : (rrg.daily ?? rrg.weekly);

  const visibleItems = useMemo(() => {
    if (!activeFrame) return [];
    const base =
      scope === "book"
        ? activeFrame.items.filter((it) => it.isBookSleeve)
        : activeFrame.items;
    return base;
  }, [activeFrame, scope]);

  const activeEtf = hoveredEtf ?? pinnedEtf;

  const { minVal, maxVal, ticks, plotted } = useMemo(() => {
    let maxDev = 2.8;
    for (const item of visibleItems) {
      const sliced = item.trail.slice(-tailLen);
      for (const p of sliced) {
        maxDev = Math.max(
          maxDev,
          Math.abs(p.rsRatio - 100),
          Math.abs(p.rsMom - 100),
        );
      }
    }
    const span = Math.ceil((maxDev + 0.55) * 2) / 2; // round up to nearest 0.5
    const minV = 100 - span;
    const maxV = 100 + span;

    const step = span <= 3.5 ? 1 : 2;
    const tickVals: number[] = [];
    for (let v = 100 - Math.floor(span / step) * step; v <= 100 + span; v += step) {
      tickVals.push(v);
    }

    const toX = (v: number) => PAD.left + ((v - minV) / (maxV - minV)) * PLOT_W;
    const toY = (v: number) => PAD.top + ((maxV - v) / (maxV - minV)) * PLOT_H;

    const rawPlotted: PlottedItem[] = visibleItems.map((item) => {
      const sliced = item.trail.slice(-tailLen);
      const pts = sliced.map((raw) => ({
        x: toX(raw.rsRatio),
        y: toY(raw.rsMom),
        raw,
      }));
      const head = pts[pts.length - 1];
      const prev = pts.length > 1 ? pts[pts.length - 2] : head;
      const dx = head.x - prev.x;
      const dy = head.y - prev.y;
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

      // Initial label offset away from incoming trail segment
      const dist = Math.hypot(dx, dy) || 1;
      let ox = (dx / dist) * 14;
      let oy = (dy / dist) * 12;
      if (Math.abs(ox) < 6 && Math.abs(oy) < 6) {
        ox = head.x >= PAD.left + PLOT_W / 2 ? 12 : -12;
        oy = -10;
      }

      return {
        item,
        pts,
        head,
        labelX: Math.max(PAD.left + 20, Math.min(VB_W - PAD.right - 22, head.x + ox)),
        labelY: Math.max(PAD.top + 14, Math.min(VB_H - PAD.bottom - 8, head.y + oy)),
        angleDeg,
      };
    });

    // Light iterative repulsion to prevent overlapping ETF labels
    for (let iter = 0; iter < 8; iter++) {
      for (let i = 0; i < rawPlotted.length; i++) {
        for (let j = i + 1; j < rawPlotted.length; j++) {
          const a = rawPlotted[i];
          const b = rawPlotted[j];
          const dx = b.labelX - a.labelX;
          const dy = b.labelY - a.labelY;
          if (Math.abs(dx) < 36 && Math.abs(dy) < 15) {
            const pushY = dy >= 0 ? 4 : -4;
            a.labelY = Math.max(PAD.top + 12, Math.min(VB_H - PAD.bottom - 8, a.labelY - pushY));
            b.labelY = Math.max(PAD.top + 12, Math.min(VB_H - PAD.bottom - 8, b.labelY + pushY));
          }
        }
      }
    }

    return {
      minVal: minV,
      maxVal: maxV,
      ticks: tickVals,
      plotted: rawPlotted,
    };
  }, [visibleItems, tailLen]);

  const sortedTableItems = useMemo(() => {
    return [...visibleItems].sort((a, b) => {
      const qa = QUADRANT_META[a.quadrant].order;
      const qb = QUADRANT_META[b.quadrant].order;
      if (qa !== qb) return qa - qb;
      return b.rsRatio + b.rsMom - (a.rsRatio + a.rsMom);
    });
  }, [visibleItems]);

  if (!activeFrame) {
    return (
      <p className="empty">
        Relative rotation dataset unavailable for this date. Switch to 1D / ~5D
        bars above.
      </p>
    );
  }

  const centerX = PAD.left + PLOT_W / 2;
  const centerY = PAD.top + PLOT_H / 2;
  const toX = (v: number) => PAD.left + ((v - minVal) / (maxVal - minVal)) * PLOT_W;
  const toY = (v: number) => PAD.top + ((maxVal - v) / (maxVal - minVal)) * PLOT_H;

  const focusedItem = activeEtf
    ? visibleItems.find((i) => i.etf === activeEtf) ?? null
    : null;

  const bookCount = activeFrame.items.filter((i) => i.isBookSleeve).length;
  const allCount = activeFrame.items.length;

  const togglePin = (etf: string) => {
    setPinnedEtf((prev) => (prev === etf ? null : etf));
  };

  return (
    <div className="rrg-wrap">
      <div className="rrg-toolbar">
        <div className="sort-pill-group" role="group" aria-label="Sector universe">
          <button
            type="button"
            className={`sort-pill${scope === "book" ? " is-active" : ""}`}
            onClick={() => {
              setScope("book");
              setPinnedEtf(null);
            }}
          >
            Book sleeves ({bookCount})
          </button>
          <button
            type="button"
            className={`sort-pill${scope === "all" ? " is-active" : ""}`}
            onClick={() => setScope("all")}
          >
            All ({allCount})
          </button>
        </div>

        <div className="rrg-toolbar__right">
          {rrg.weekly && rrg.daily ? (
            <div className="sort-pill-group" role="group" aria-label="Timeframe">
              <button
                type="button"
                className={`sort-pill${cadence === "weekly" ? " is-active" : ""}`}
                onClick={() => setCadence("weekly")}
                title="10-week rolling window (classic institutional rotation)"
              >
                Weekly
              </button>
              <button
                type="button"
                className={`sort-pill${cadence === "daily" ? " is-active" : ""}`}
                onClick={() => setCadence("daily")}
                title="20-day rolling window (faster tactical turns)"
              >
                Daily
              </button>
            </div>
          ) : null}

          <div className="sort-pill-group" role="group" aria-label="Trail length">
            {([4, 6, 8] as const).map((n) => (
              <button
                key={n}
                type="button"
                className={`sort-pill${tailLen === n ? " is-active" : ""}`}
                onClick={() => setTailLen(n)}
                title={`Show ${n}-${cadence === "weekly" ? "week" : "day"} rotation trail`}
              >
                {n}{cadence === "weekly" ? "w" : "d"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Focused sector callout bar */}
      <div className="rrg-readout" aria-live="polite">
        {focusedItem ? (
          <>
            <span
              className="rrg-swatch"
              style={{ background: focusedItem.color }}
            />
            <strong className="mono">{focusedItem.etf}</strong>
            <span className="rrg-readout__sector">{focusedItem.sector}</span>
            <span className={`rrg-q-pill is-q-${focusedItem.quadrant}`}>
              {focusedItem.prevQuadrant !== focusedItem.quadrant
                ? `${QUADRANT_META[focusedItem.prevQuadrant].short} → ${QUADRANT_META[focusedItem.quadrant].label}`
                : QUADRANT_META[focusedItem.quadrant].label}
            </span>
            <span className="rrg-readout__nums mono">
              RS {focusedItem.rsRatio.toFixed(1)} · Mom{" "}
              {focusedItem.rsMom.toFixed(1)}
            </span>
            {focusedItem.holdings.length > 0 ? (
              <span className="rrg-readout__holdings">
                {focusedItem.holdings.map((h) =>
                  onSelectTicker ? (
                    <button
                      key={h}
                      type="button"
                      className="ticker-inline-btn"
                      onClick={() => onSelectTicker(h)}
                    >
                      {h}
                    </button>
                  ) : (
                    <strong key={h} className="mono">
                      {h}
                    </strong>
                  ),
                )}
              </span>
            ) : null}
            {pinnedEtf === focusedItem.etf ? (
              <button
                type="button"
                className="rrg-readout__unpin"
                onClick={() => setPinnedEtf(null)}
              >
                Clear
              </button>
            ) : null}
          </>
        ) : (
          <span className="rrg-readout__hint">
            Hover or click any trail to inspect dated rotation steps ·{" "}
            <span className="mono">{activeFrame.windowLabel}</span> · as of{" "}
            <span className="mono">{activeFrame.asOf}</span>
          </span>
        )}
      </div>

      {/* SVG Canvas */}
      <div className="rrg-canvas-wrap">
        <svg
          className="rrg-svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          role="img"
          aria-label={`Relative rotation map vs ${rrg.benchmark} as of ${activeFrame.asOf}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPinnedEtf(null);
          }}
        >
          {/* Four quadrant subtle background tints */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={PLOT_W / 2}
            height={PLOT_H / 2}
            className="rrg-quad rrg-quad--improving"
          />
          <rect
            x={centerX}
            y={PAD.top}
            width={PLOT_W / 2}
            height={PLOT_H / 2}
            className="rrg-quad rrg-quad--leading"
          />
          <rect
            x={PAD.left}
            y={centerY}
            width={PLOT_W / 2}
            height={PLOT_H / 2}
            className="rrg-quad rrg-quad--lagging"
          />
          <rect
            x={centerX}
            y={centerY}
            width={PLOT_W / 2}
            height={PLOT_H / 2}
            className="rrg-quad rrg-quad--weakening"
          />

          {/* Subtle gridlines */}
          {ticks.map((t) => {
            const x = toX(t);
            const y = toY(t);
            const isCenter = t === 100;
            return (
              <g key={t}>
                {!isCenter ? (
                  <>
                    <line
                      x1={x}
                      y1={PAD.top}
                      x2={x}
                      y2={VB_H - PAD.bottom}
                      className="rrg-gridline"
                    />
                    <line
                      x1={PAD.left}
                      y1={y}
                      x2={VB_W - PAD.right}
                      y2={y}
                      className="rrg-gridline"
                    />
                  </>
                ) : null}
                <text
                  x={x}
                  y={VB_H - PAD.bottom + 15}
                  textAnchor="middle"
                  className="rrg-tick"
                >
                  {t}
                </text>
                <text
                  x={PAD.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="rrg-tick"
                >
                  {t}
                </text>
              </g>
            );
          })}

          {/* Outer plot frame */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={PLOT_W}
            height={PLOT_H}
            fill="none"
            className="rrg-frame"
          />

          {/* Center (100, 100) crosshairs */}
          <line
            x1={centerX}
            y1={PAD.top}
            x2={centerX}
            y2={VB_H - PAD.bottom}
            className="rrg-axis-100"
          />
          <line
            x1={PAD.left}
            y1={centerY}
            x2={VB_W - PAD.right}
            y2={centerY}
            className="rrg-axis-100"
          />

          {/* Quadrant corner labels */}
          <text
            x={PAD.left + 10}
            y={PAD.top + 16}
            className="rrg-q-label rrg-q-label--improving"
          >
            IMPROVING
          </text>
          <text
            x={VB_W - PAD.right - 10}
            y={PAD.top + 16}
            textAnchor="end"
            className="rrg-q-label rrg-q-label--leading"
          >
            LEADING
          </text>
          <text
            x={PAD.left + 10}
            y={VB_H - PAD.bottom - 9}
            className="rrg-q-label rrg-q-label--lagging"
          >
            LAGGING
          </text>
          <text
            x={VB_W - PAD.right - 10}
            y={VB_H - PAD.bottom - 9}
            textAnchor="end"
            className="rrg-q-label rrg-q-label--weakening"
          >
            WEAKENING
          </text>

          {/* Axis titles */}
          <text
            x={centerX}
            y={VB_H - 6}
            textAnchor="middle"
            className="rrg-axis-title"
          >
            RS-Ratio (Relative Strength vs {rrg.benchmark}) →
          </text>
          <text
            x={13}
            y={centerY}
            textAnchor="middle"
            transform={`rotate(-90 13 ${centerY})`}
            className="rrg-axis-title"
          >
            RS-Momentum →
          </text>

          {/* Trails & Dots — render non-focused first, focused on top */}
          {[...plotted]
            .sort((a, b) => {
              const aHot = a.item.etf === activeEtf ? 2 : a.item.isBookSleeve ? 1 : 0;
              const bHot = b.item.etf === activeEtf ? 2 : b.item.isBookSleeve ? 1 : 0;
              return aHot - bHot;
            })
            .map(({ item, pts, head, labelX, labelY }) => {
              const isSelected = activeEtf === item.etf;
              const isDimmed =
                activeEtf != null
                  ? !isSelected
                  : scope === "all" && !item.isBookSleeve;
              const pathD = smoothPath(pts);

              return (
                <g
                  key={item.etf}
                  className={`rrg-series${isDimmed ? " is-dimmed" : ""}${isSelected ? " is-selected" : ""}`}
                  onMouseEnter={() => setHoveredEtf(item.etf)}
                  onMouseLeave={() => setHoveredEtf(null)}
                  onClick={() => togglePin(item.etf)}
                  style={{ cursor: "pointer" }}
                >
                  {/* Wide invisible hit target along trail */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                  />

                  {/* Smooth trail curve */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={item.color}
                    strokeWidth={isSelected ? 2.8 : item.isBookSleeve ? 2 : 1.35}
                    strokeDasharray={item.isTheme ? "4 3" : undefined}
                    strokeLinecap="round"
                    strokeOpacity={isDimmed ? 0.24 : isSelected ? 1 : 0.78}
                  />

                  {/* Historical trail markers (tapering size & opacity) */}
                  {pts.slice(0, -1).map((pt, idx) => {
                    const ratio = (idx + 1) / pts.length;
                    const r = isSelected ? 2.5 + ratio * 1.4 : 1.7 + ratio * 1.1;
                    return (
                      <g key={pt.raw.date}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={r}
                          fill={item.color}
                          fillOpacity={isDimmed ? 0.2 : 0.35 + ratio * 0.5}
                        />
                        {isSelected && (idx === 0 || idx === Math.floor(pts.length / 2)) ? (
                          <text
                            x={pt.x}
                            y={pt.y - 6}
                            textAnchor="middle"
                            className="rrg-step-date"
                          >
                            {fmtShortDate(pt.raw.date)}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}

                  {/* Head dot */}
                  {isSelected ? (
                    <circle
                      cx={head.x}
                      cy={head.y}
                      r={9}
                      fill={item.color}
                      fillOpacity={0.2}
                    />
                  ) : null}
                  <circle
                    cx={head.x}
                    cy={head.y}
                    r={isSelected ? 5.6 : item.isBookSleeve ? 4.6 : 3.6}
                    fill={item.color}
                    stroke="var(--surface)"
                    strokeWidth={1.6}
                    fillOpacity={isDimmed ? 0.35 : 1}
                  />

                  {/* Ticker label */}
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor="middle"
                    className={`rrg-etf-label${isSelected ? " is-selected" : ""}${!item.isBookSleeve ? " is-nonbook" : ""}`}
                    fillOpacity={isDimmed ? 0.45 : 1}
                  >
                    {item.etf}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>

      {/* Quadrant summary table */}
      <div className="rrg-table-wrap">
        <table className="holdings-table rrg-table">
          <thead>
            <tr>
              <th>ETF</th>
              <th>Quadrant</th>
              <th className="num">RS-Ratio</th>
              <th className="num">RS-Mom</th>
              <th>Book sleeve</th>
            </tr>
          </thead>
          <tbody>
            {sortedTableItems.map((item) => {
              const isSelected = activeEtf === item.etf;
              const shifted = item.prevQuadrant !== item.quadrant;
              return (
                <tr
                  key={item.etf}
                  className={isSelected ? "is-row-hover" : undefined}
                  onMouseEnter={() => setHoveredEtf(item.etf)}
                  onMouseLeave={() => setHoveredEtf(null)}
                  onClick={() => togglePin(item.etf)}
                  style={{ cursor: "pointer" }}
                >
                  <td>
                    <span className="rrg-table__etf">
                      <span
                        className="rrg-swatch"
                        style={{ background: item.color }}
                      />
                      <span className="mono">{item.etf}</span>
                      <span className="rrg-table__name">{item.sector}</span>
                    </span>
                  </td>
                  <td>
                    <span className={`rrg-q-pill is-q-${item.quadrant}`}>
                      {shifted
                        ? `${QUADRANT_META[item.prevQuadrant].short} → ${QUADRANT_META[item.quadrant].label}`
                        : QUADRANT_META[item.quadrant].label}
                    </span>
                  </td>
                  <td
                    className={`num mono ${item.rsRatio >= 100 ? "is-up" : "is-down"}`}
                  >
                    {item.rsRatio.toFixed(1)}
                  </td>
                  <td
                    className={`num mono ${item.rsMom >= 100 ? "is-up" : "is-down"}`}
                  >
                    {item.rsMom.toFixed(1)}
                  </td>
                  <td>
                    {item.holdings.length > 0 ? (
                      <span className="rrg-holdings-cell">
                        {item.holdings.map((h) =>
                          onSelectTicker ? (
                            <button
                              key={h}
                              type="button"
                              className="ticker-inline-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTicker(h);
                              }}
                            >
                              {h}
                            </button>
                          ) : (
                            <span key={h} className="mono">
                              {h}
                            </span>
                          ),
                        )}
                      </span>
                    ) : (
                      <span className="muted-dash">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="panel__footnote">
        RRG-style open-source proxy vs {rrg.benchmark} (smoothed rolling z-score
        of relative strength &amp; momentum centered at 100; not proprietary JdK
        RRG®). Source: {rrg.source}.
      </p>
    </div>
  );
}
