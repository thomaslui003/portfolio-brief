import { cleanInlineMarkdown, extractSectionByNeedle } from "./md";

export type BandLevel = "Low" | "Mid" | "High" | "n/a";
export type GateStatus = "yes" | "no" | "na";

export type ValuationBandRow = {
  ticker: string;
  fwdPs: number | null;
  psMin: number | null;
  psMax: number | null;
  psBand: BandLevel;
  /** 0–100 clamped linear position inside [psMin, psMax]. */
  psPosPct: number | null;
  /** True if spot fwd P/S is strictly below historical min. */
  belowMin: boolean;
  fwdPe: number | null;
  peBand: BandLevel;
  gate: string;
  gateStatus: GateStatus;
};

export type ValuationBandsData = {
  rows: ValuationBandRow[];
  method: string | null;
};

function parseNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[*_`x,~]/gi, "").replace(/[−–—]/g, "-").trim();
  if (!cleaned || cleaned === "-" || cleaned.toLowerCase() === "n/a") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseBand(raw: string | undefined): BandLevel {
  const cleaned = cleanInlineMarkdown(raw ?? "").toLowerCase();
  if (cleaned === "low") return "Low";
  if (cleaned === "mid") return "Mid";
  if (cleaned === "high") return "High";
  return "n/a";
}

function parseGateStatus(raw: string): GateStatus {
  const t = raw.toLowerCase().trim();
  if (!t || t === "n/a" || t === "—") return "na";
  if (t.startsWith("yes")) return "yes";
  return "no";
}

export function bandToneClass(band: BandLevel): string {
  if (band === "Low") return "is-band-low";
  if (band === "High") return "is-band-high";
  if (band === "Mid") return "is-band-mid";
  return "is-band-na";
}

/**
 * Parse `## Valuation bands (fwd P/S house metric)` table + method note.
 * Expected columns: | Ticker | Fwd P/S | P/S min | P/S max | P/S band | Fwd P/E | P/E band | Gate |
 */
export function extractValuationBands(md: string): ValuationBandsData {
  const body = extractSectionByNeedle(md, "valuation bands");
  if (!body) return { rows: [], method: null };

  const rows: ValuationBandRow[] = [];
  const nonTableLines: string[] = [];

  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (!trimmed.startsWith("|")) {
      nonTableLines.push(trimmed);
      continue;
    }

    const cells = trimmed
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 7) continue;

    const ticker = cleanInlineMarkdown(cells[0]).toUpperCase();
    if (!/^[A-Z.]{1,6}$/.test(ticker) || ticker === "TICKER") continue;
    if (/^[-:]+$/.test(cells[1])) continue;

    const fwdPs = parseNum(cells[1]);
    const psMin = parseNum(cells[2]);
    const psMax = parseNum(cells[3]);
    const psBand = parseBand(cells[4]);
    const fwdPe = parseNum(cells[5]);
    const peBand = parseBand(cells[6]);
    const gate = cleanInlineMarkdown(cells[7] ?? "n/a") || "n/a";
    const gateStatus = parseGateStatus(gate);

    let psPosPct: number | null = null;
    let belowMin = false;
    if (fwdPs != null && psMin != null && psMax != null && psMax > psMin) {
      const rawPct = ((fwdPs - psMin) / (psMax - psMin)) * 100;
      belowMin = fwdPs < psMin;
      psPosPct = Math.max(0, Math.min(100, rawPct));
    }

    rows.push({
      ticker,
      fwdPs,
      psMin,
      psMax,
      psBand,
      psPosPct,
      belowMin,
      fwdPe,
      peBand,
      gate,
      gateStatus,
    });
  }

  const method = nonTableLines.length
    ? cleanInlineMarkdown(nonTableLines.join(" "))
    : null;

  return { rows, method };
}
