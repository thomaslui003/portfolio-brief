"use client";

import { useState } from "react";
import type { RrgSnapshot } from "@/lib/rrg";
import type { SectorTapeRow } from "@/lib/sectorTape";
import { SectorRotationChart } from "./SectorRotationChart";
import { SectorRrgChart } from "./SectorRrgChart";

type Props = {
  rows: SectorTapeRow[];
  rrg: RrgSnapshot | null;
  asOf?: string;
  onSelectTicker?: (ticker: string) => void;
};

/**
 * Unified Sector Rotation card combining:
 *  - Relative Rotation Map (multi-week / daily RRG-style trajectory vs SPY)
 *  - 1D / ~5D SPDR bar breakdown (from today's brief)
 */
export function SectorRotationPanel({
  rows,
  rrg,
  asOf,
  onSelectTicker,
}: Props) {
  const hasRrg = Boolean(rrg && (rrg.weekly || rrg.daily));
  const hasBars = rows.length > 0;
  const [mode, setMode] = useState<"rrg" | "bars">(hasRrg ? "rrg" : "bars");

  if (!hasRrg && !hasBars) return null;

  const activeMode = hasRrg && hasBars ? mode : hasRrg ? "rrg" : "bars";

  return (
    <section className="rotation" aria-labelledby="rotation-heading">
      <div className="rotation__head panel__head--row">
        <div>
          <h2 id="rotation-heading">Sector rotation</h2>
          <p className="rotation__meta">
            {activeMode === "rrg"
              ? `Relative Rotation Map vs ${rrg?.benchmark ?? "SPY"} · clockwise cycle · price leadership (not fund flows)`
              : `SPDR Select Sector · 1D vs ~5D${asOf ? ` · as of ${asOf}` : ""} · price leadership (not fund flows)`}
          </p>
        </div>

        {hasRrg && hasBars ? (
          <div className="sort-pill-group" role="tablist" aria-label="Sector rotation view">
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "rrg"}
              className={`sort-pill${activeMode === "rrg" ? " is-active" : ""}`}
              onClick={() => setMode("rrg")}
            >
              Rotation Map
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "bars"}
              className={`sort-pill${activeMode === "bars" ? " is-active" : ""}`}
              onClick={() => setMode("bars")}
            >
              1D / ~5D Bars
            </button>
          </div>
        ) : null}
      </div>

      {activeMode === "rrg" && rrg ? (
        <SectorRrgChart rrg={rrg} onSelectTicker={onSelectTicker} />
      ) : (
        <SectorRotationChart rows={rows} asOf={asOf} embedded />
      )}
    </section>
  );
}
