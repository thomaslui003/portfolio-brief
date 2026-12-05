import fs from "node:fs";
import path from "node:path";
import { parseCalendarMarkdown, type CalendarEvent } from "./calendarEvents";
import { parseHoldingsMarkdown, type HoldingsSnapshot } from "./holdings";
import {
  computeRrgSnapshot,
  type RawRrgDataset,
  type RrgSnapshot,
} from "./rrg";

let cachedRrgDataset: RawRrgDataset | null | undefined;

function loadRrgDataset(): RawRrgDataset | null {
  if (cachedRrgDataset !== undefined) return cachedRrgDataset;
  const file = path.join(process.cwd(), "..", "data", "sector-rrg.json");
  if (!fs.existsSync(file)) {
    cachedRrgDataset = null;
    return null;
  }
  try {
    cachedRrgDataset = JSON.parse(
      fs.readFileSync(file, "utf8"),
    ) as RawRrgDataset;
    return cachedRrgDataset;
  } catch {
    cachedRrgDataset = null;
    return null;
  }
}

export function getRrgSnapshot(asOf: string): RrgSnapshot | null {
  const raw = loadRrgDataset();
  if (!raw) return null;
  return computeRrgSnapshot(raw, asOf);
}

export function getHoldings(): HoldingsSnapshot {
  const file = path.join(process.cwd(), "..", "holdings.md");
  if (!fs.existsSync(file)) {
    return {
      asOf: null,
      marksAsOf: null,
      qtyCostAsOf: null,
      totalMv: null,
      totalCostBasis: null,
      totalPnlDollar: null,
      totalPnlPct: null,
      currency: "USD",
      positions: [],
    };
  }
  return parseHoldingsMarkdown(fs.readFileSync(file, "utf8"));
}

const RECAP_EVENT_RE =
  /\b(us cash|asia\/hk spillover|asia spillover|cash reopen|cash open|cash close)\b/i;

export function getUpcomingEvents(asOf: string, days = 21): CalendarEvent[] {
  const file = path.join(process.cwd(), "..", "calendar.md");
  if (!fs.existsSync(file)) return [];
  const all = parseCalendarMarkdown(fs.readFileSync(file, "utf8"));
  const end = new Date(`${asOf}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + days);
  const endStr = end.toISOString().slice(0, 10);

  return all
    .filter((e) => {
      if (!e.startDate || e.startDate < asOf || e.startDate > endStr) return false;
      if (/^(Printed|Confirmed|Opened)\b/i.test(e.notes)) return false;
      if (RECAP_EVENT_RE.test(e.event)) return false;
      return true;
    })
    .sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""));
}
