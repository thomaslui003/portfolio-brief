/**
 * RRG-style Relative Rotation calculation (open-source proxy vs SPY).
 *
 * Computes smoothed rolling z-scores centered at 100:
 *   RS        = 100 * (ETF / SPY)
 *   RS-Ratio  = EMA(100 + 2 * z(RS, window))
 *   ROC       = 100 * (RS-Ratio[t] / RS-Ratio[t - rocStep] - 1)
 *   RS-Mom    = EMA(100 + 2 * z(ROC, window))
 *
 * Scaling by 2 maps ±1σ to 98..102 and ±2σ to 96..104, matching standard
 * institutional quadrant scales while keeping pure relative-strength ordering.
 */

export type RrgQuadrant = "leading" | "weakening" | "lagging" | "improving";

export type RrgPoint = {
  date: string;
  rsRatio: number;
  rsMom: number;
};

export type RrgSeriesItem = {
  etf: string;
  sector: string;
  isBookSleeve: boolean;
  isTheme: boolean;
  holdings: string[];
  color: string;
  quadrant: RrgQuadrant;
  /** Quadrant at start of the 6-period trail (to detect transitions). */
  prevQuadrant: RrgQuadrant;
  /** Latest point (last element of trail). */
  rsRatio: number;
  rsMom: number;
  /** Up to 8 trailing points ordered oldest -> newest. */
  trail: RrgPoint[];
};

export type RrgTimeframeData = {
  asOf: string;
  windowLabel: string;
  items: RrgSeriesItem[];
};

export type RrgSnapshot = {
  benchmark: string;
  source: string;
  asOf: string;
  weekly: RrgTimeframeData | null;
  daily: RrgTimeframeData | null;
};

export type RawRrgDataset = {
  asOf: string;
  benchmark: string;
  source: string;
  dates: string[];
  series: Record<string, number[]>;
};

type SectorMeta = {
  etf: string;
  sector: string;
  isBookSleeve: boolean;
  isTheme?: boolean;
  holdings: string[];
  color: string;
};

export const RRG_UNIVERSE: SectorMeta[] = [
  {
    etf: "XLV",
    sector: "Health Care",
    isBookSleeve: true,
    holdings: ["UNH"],
    color: "#3b82f6",
  },
  {
    etf: "XLP",
    sector: "Consumer Staples",
    isBookSleeve: true,
    holdings: ["COST", "PG", "HSY"],
    color: "#10b981",
  },
  {
    etf: "XLI",
    sector: "Industrials",
    isBookSleeve: true,
    holdings: ["ODFL"],
    color: "#f59e0b",
  },
  {
    etf: "XLRE",
    sector: "Real Estate",
    isBookSleeve: true,
    holdings: ["LEN"],
    color: "#ef4444",
  },
  {
    etf: "XLY",
    sector: "Consumer Discretionary",
    isBookSleeve: true,
    holdings: ["TSLA"],
    color: "#ec4899",
  },
  {
    etf: "XLK",
    sector: "Technology",
    isBookSleeve: true,
    holdings: ["TSLA"],
    color: "#8b5cf6",
  },
  {
    etf: "ARKX",
    sector: "Space Theme (ETF)",
    isBookSleeve: true,
    isTheme: true,
    holdings: ["SPCX"],
    color: "#06b6d4",
  },
  {
    etf: "XLF",
    sector: "Financials",
    isBookSleeve: false,
    holdings: [],
    color: "#64748b",
  },
  {
    etf: "XLE",
    sector: "Energy",
    isBookSleeve: false,
    holdings: [],
    color: "#84cc16",
  },
  {
    etf: "XLB",
    sector: "Materials",
    isBookSleeve: false,
    holdings: [],
    color: "#d97706",
  },
  {
    etf: "XLU",
    sector: "Utilities",
    isBookSleeve: false,
    holdings: [],
    color: "#6366f1",
  },
  {
    etf: "XLC",
    sector: "Communication Services",
    isBookSleeve: false,
    holdings: [],
    color: "#14b8a6",
  },
];

export function classifyQuadrant(rsRatio: number, rsMom: number): RrgQuadrant {
  if (rsRatio >= 100 && rsMom >= 100) return "leading";
  if (rsRatio >= 100 && rsMom < 100) return "weakening";
  if (rsRatio < 100 && rsMom < 100) return "lagging";
  return "improving";
}

function ema(values: (number | null)[], span: number): (number | null)[] {
  const alpha = 2 / (span + 1);
  const out: (number | null)[] = new Array(values.length).fill(null);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v == null || !Number.isFinite(v)) continue;
    prev = prev == null ? v : alpha * v + (1 - alpha) * prev;
    out[i] = prev;
  }
  return out;
}

function rollingZ(
  values: (number | null)[],
  window: number,
  scale = 2,
): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  for (let i = window - 1; i < values.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = i - window + 1; j <= i; j++) {
      const v = values[j];
      if (v != null && Number.isFinite(v)) {
        sum += v;
        count++;
      }
    }
    if (count < window) continue;
    const mean = sum / count;
    let sq = 0;
    for (let j = i - window + 1; j <= i; j++) {
      const d = (values[j] as number) - mean;
      sq += d * d;
    }
    const std = Math.sqrt(sq / count);
    const cur = values[i] as number;
    const z = std > 1e-9 ? (cur - mean) / std : 0;
    // Clamp extreme outliers (> ±3.5σ) so single-week shocks don't squash all other trails
    const clamped = Math.max(-3.5, Math.min(3.5, z));
    out[i] = 100 + scale * clamped;
  }
  return out;
}

/** ISO week key (YYYY-Www) for resampling daily closes to week-end closes. */
function isoWeekKey(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function resampleWeekly(
  dates: string[],
  series: Record<string, number[]>,
  maxIdx: number,
): { dates: string[]; series: Record<string, number[]> } {
  const weekLastIdx: number[] = [];
  let currentWeek = "";

  for (let i = 0; i <= maxIdx; i++) {
    const wk = isoWeekKey(dates[i]);
    if (wk !== currentWeek) {
      weekLastIdx.push(i);
      currentWeek = wk;
    } else {
      weekLastIdx[weekLastIdx.length - 1] = i;
    }
  }

  const outDates = weekLastIdx.map((idx) => dates[idx]);
  const outSeries: Record<string, number[]> = {};
  for (const [sym, vals] of Object.entries(series)) {
    outSeries[sym] = weekLastIdx.map((idx) => vals[idx]);
  }
  return { dates: outDates, series: outSeries };
}

function computeTimeframe(
  dates: string[],
  series: Record<string, number[]>,
  benchmark: string,
  opts: {
    window: number;
    rocStep: number;
    smoothSpan: number;
    maxTail: number;
    windowLabel: string;
  },
): RrgTimeframeData | null {
  const bench = series[benchmark];
  if (!bench || dates.length < opts.window * 2 + opts.rocStep + 2) {
    return null;
  }

  const items: RrgSeriesItem[] = [];

  for (const meta of RRG_UNIVERSE) {
    const prices = series[meta.etf];
    if (!prices || prices.length !== bench.length) continue;

    const rs: (number | null)[] = prices.map((p, i) =>
      bench[i] > 0 && p > 0 ? (100 * p) / bench[i] : null,
    );
    const rsRatioRaw = rollingZ(rs, opts.window, 2);
    const rsRatio = ema(rsRatioRaw, opts.smoothSpan);

    const roc: (number | null)[] = rsRatio.map((v, i) => {
      if (i < opts.rocStep || v == null) return null;
      const prev = rsRatio[i - opts.rocStep];
      if (prev == null || prev === 0) return null;
      return 100 * (v / prev - 1);
    });

    const rsMomRaw = rollingZ(roc, opts.window, 2);
    const rsMom = ema(rsMomRaw, opts.smoothSpan);

    const points: RrgPoint[] = [];
    for (let i = 0; i < dates.length; i++) {
      const x = rsRatio[i];
      const y = rsMom[i];
      if (x != null && y != null) {
        points.push({
          date: dates[i],
          rsRatio: Math.round(x * 100) / 100,
          rsMom: Math.round(y * 100) / 100,
        });
      }
    }

    if (points.length < 2) continue;
    const trail = points.slice(-opts.maxTail);
    const latest = trail[trail.length - 1];
    const refPoint = trail[Math.max(0, trail.length - 6)];

    items.push({
      etf: meta.etf,
      sector: meta.sector,
      isBookSleeve: meta.isBookSleeve,
      isTheme: Boolean(meta.isTheme),
      holdings: meta.holdings,
      color: meta.color,
      quadrant: classifyQuadrant(latest.rsRatio, latest.rsMom),
      prevQuadrant: classifyQuadrant(refPoint.rsRatio, refPoint.rsMom),
      rsRatio: latest.rsRatio,
      rsMom: latest.rsMom,
      trail,
    });
  }

  if (!items.length) return null;

  return {
    asOf: dates[dates.length - 1],
    windowLabel: opts.windowLabel,
    items,
  };
}

/**
 * Compute Weekly + Daily RRG snapshots sliced up to `asOfDate` (inclusive).
 */
export function computeRrgSnapshot(
  raw: RawRrgDataset,
  asOfDate: string,
): RrgSnapshot | null {
  if (!raw.dates.length) return null;

  let maxIdx = -1;
  for (let i = 0; i < raw.dates.length; i++) {
    if (raw.dates[i] <= asOfDate) maxIdx = i;
    else break;
  }
  if (maxIdx < 30) return null;

  const dailyDates = raw.dates.slice(0, maxIdx + 1);
  const dailySeries: Record<string, number[]> = {};
  for (const [sym, vals] of Object.entries(raw.series)) {
    dailySeries[sym] = vals.slice(0, maxIdx + 1);
  }

  const weeklyInput = resampleWeekly(raw.dates, raw.series, maxIdx);

  const weekly = computeTimeframe(
    weeklyInput.dates,
    weeklyInput.series,
    raw.benchmark,
    {
      window: 10,
      rocStep: 1,
      smoothSpan: 3,
      maxTail: 8,
      windowLabel: "10w rolling vs SPY",
    },
  );

  const daily = computeTimeframe(dailyDates, dailySeries, raw.benchmark, {
    window: 20,
    rocStep: 5,
    smoothSpan: 4,
    maxTail: 8,
    windowLabel: "20d rolling vs SPY",
  });

  if (!weekly && !daily) return null;

  return {
    benchmark: raw.benchmark,
    source: raw.source,
    asOf: dailyDates[dailyDates.length - 1],
    weekly,
    daily,
  };
}
