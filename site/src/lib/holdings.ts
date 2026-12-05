import { parseMoney, parseSignedPct, stripBold } from "./md";

export type Holding = {
  ticker: string;
  name: string;
  qty: number | null;
  price: number | null;
  cost: number | null;
  mv: number | null;
  weight: number | null;
  pnlPct: number | null;
  pnlDollar: number | null;
  costBasis: number | null;
  tags: string[];
  thesis: string;
  kill: string;
};

export type HoldingsSnapshot = {
  /** Yahoo marks date (Marks as-of, else legacy As-of). */
  asOf: string | null;
  marksAsOf: string | null;
  qtyCostAsOf: string | null;
  totalMv: number | null;
  totalCostBasis: number | null;
  totalPnlDollar: number | null;
  totalPnlPct: number | null;
  currency: string;
  positions: Holding[];
};

export type Cluster = {
  id: string;
  name: string;
  tickers: string[];
  weight: number;
  softLimit: number | null;
  note: string;
};

/** Policy limits from rules.md */
export const POLICY_LIMITS = {
  singleNameSoft: 22,
  singleNameHard: 25,
  topThreeSoft: 60,
  cyclicalSoft: 35,
  highBetaSoft: 20,
} as const;

const CLUSTERS: {
  id: string;
  name: string;
  tickers: string[];
  softLimit: number | null;
  note: string;
}[] = [
  {
    id: "core",
    name: "Core compounders",
    tickers: ["UNH", "COST", "ODFL"],
    softLimit: POLICY_LIMITS.topThreeSoft,
    note: "Largest long-term compounders — overlaps staples & cyclical",
  },
  {
    id: "cyclical",
    name: "Cyclical",
    tickers: ["ODFL", "LEN"],
    softLimit: POLICY_LIMITS.cyclicalSoft,
    note: "Freight + housing / rates sensitivity",
  },
  {
    id: "staples",
    name: "Staples ballast",
    tickers: ["COST", "PG", "HSY"],
    softLimit: null,
    note: "Defensive sleeve — watch valuation & cocoa",
  },
  {
    id: "highbeta",
    name: "High-beta / theme",
    tickers: ["TSLA", "SPCX"],
    softLimit: POLICY_LIMITS.highBetaSoft,
    note: "Narrative and multiple risk",
  },
];

function cell(raw: string): string {
  return stripBold(raw).trim();
}

export function parseHoldingsMarkdown(md: string): HoldingsSnapshot {
  const marksAsOf =
    /\*\*Marks as-of:\*\*\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/.exec(md)?.[1] ??
    /\*\*As-of:\*\*\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/.exec(md)?.[1] ??
    null;
  const qtyCostAsOf =
    /\*\*Qty\/cost as-of:\*\*\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/.exec(md)?.[1] ??
    null;
  const asOf = marksAsOf;
  const totalRaw = /Total MV[^\d]*([\d,]+(?:\.\d+)?)/i.exec(md)?.[1] ?? null;
  const parsedTotalMv = totalRaw ? parseMoney(totalRaw) : null;

  const positions: Holding[] = [];
  for (const line of md.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 10) continue;
    const ticker = cell(cells[0]).toUpperCase();
    if (!/^[A-Z.]{1,6}$/.test(ticker) || ticker === "TICKER") continue;
    if (/^[-:]+$/.test(cells[1])) continue;

    const qty = parseMoney(cells[2]);
    const price = parseMoney(cells[3]);
    const cost = parseMoney(cells[4]);
    const mv = parseMoney(cells[5]);
    const weight = parseSignedPct(cells[6]);
    const pnlPct = parseSignedPct(cells[7]);

    const costBasis = qty != null && cost != null ? qty * cost : null;
    const pnlDollar =
      mv != null && costBasis != null
        ? mv - costBasis
        : qty != null && price != null && cost != null
          ? (price - cost) * qty
          : null;

    positions.push({
      ticker,
      name: cell(cells[1]),
      qty,
      price,
      cost,
      mv,
      weight,
      pnlPct,
      pnlDollar,
      costBasis,
      tags: cell(cells[8])
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      thesis: cell(cells[9] ?? ""),
      kill: cell(cells[10] ?? ""),
    });
  }

  const sumMv = positions.reduce((s, p) => s + (p.mv ?? 0), 0);
  const sumCost = positions.reduce((s, p) => s + (p.costBasis ?? 0), 0);
  const totalMv = parsedTotalMv ?? (sumMv > 0 ? sumMv : null);
  const totalCostBasis = sumCost > 0 ? sumCost : null;
  const totalPnlDollar =
    sumMv > 0 && totalCostBasis != null ? sumMv - totalCostBasis : null;
  const totalPnlPct =
    totalPnlDollar != null && totalCostBasis && totalCostBasis > 0
      ? (totalPnlDollar / totalCostBasis) * 100
      : null;

  return {
    asOf,
    marksAsOf,
    qtyCostAsOf,
    totalMv,
    totalCostBasis,
    totalPnlDollar,
    totalPnlPct,
    currency: "USD",
    positions,
  };
}

/** Return top N positions strictly sorted by portfolio weight descending. */
export function topPositions(snapshot: HoldingsSnapshot, n = 3): Holding[] {
  return [...snapshot.positions]
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .slice(0, n);
}

export function clustersFor(snapshot: HoldingsSnapshot): Cluster[] {
  const byTicker = new Map(snapshot.positions.map((p) => [p.ticker, p]));
  return CLUSTERS.map((c) => {
    const weight = c.tickers.reduce((sum, t) => sum + (byTicker.get(t)?.weight ?? 0), 0);
    return { ...c, weight };
  });
}

export function underwater(snapshot: HoldingsSnapshot): Holding[] {
  return [...snapshot.positions]
    .filter((p) => p.pnlPct != null && p.pnlPct < 0)
    .sort((a, b) => (a.pnlPct ?? 0) - (b.pnlPct ?? 0));
}
