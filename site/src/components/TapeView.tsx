"use client";

import type { PremarketTapeRow } from "@/lib/premarketTape";
import type { RrgSnapshot } from "@/lib/rrg";
import type { SectorTapeRow } from "@/lib/sectorTape";
import { stripMarkdownTables } from "@/lib/md";
import { InlineMarkdown } from "./InlineMarkdown";
import { MarkdownBody } from "./MarkdownBody";
import { PremarketChart } from "./PremarketChart";
import { SectorRotationPanel } from "./SectorRotationPanel";

type Props = {
  asOf: string;
  premarketTape: PremarketTapeRow[];
  sectorTape: SectorTapeRow[];
  rrg?: RrgSnapshot | null;
  regime: string;
  premarketNarrative: string;
  flowsNarrative: string;
  bookMap: string | null;
  kpis: string[];
  onSelectTicker?: (ticker: string) => void;
};

export function TapeView({
  asOf,
  premarketTape,
  sectorTape,
  rrg = null,
  regime,
  premarketNarrative,
  flowsNarrative,
  bookMap,
  kpis,
  onSelectTicker,
}: Props) {
  return (
    <div className="desk-grid">
      <div className="desk-grid__main">
        {sectorTape.length > 0 || rrg ? (
          <SectorRotationPanel
            rows={sectorTape}
            rrg={rrg}
            asOf={asOf}
            onSelectTicker={onSelectTicker}
          />
        ) : null}

        {premarketTape.length > 0 ? (
          <PremarketChart
            rows={premarketTape}
            asOf={asOf}
            onSelectTicker={onSelectTicker}
          />
        ) : (
          <section className="panel">
            <p className="empty">
              No premarket table in this brief (holiday or weekend).
            </p>
          </section>
        )}

        {regime ? (
          <section className="panel" aria-labelledby="regime-heading">
            <header className="panel__head">
              <h2 id="regime-heading">Market regime</h2>
              <p className="panel__meta">US + Asia/HK overnight macro tape</p>
            </header>
            <MarkdownBody content={regime} hideH1 />
          </section>
        ) : null}
      </div>

      <aside className="desk-grid__rail">
        {bookMap ? (
          <section className="panel panel--rail" aria-labelledby="map-heading">
            <header className="panel__head">
              <h2 id="map-heading">Book map</h2>
              <p className="panel__meta">
                Does sector rotation favor or fight this book?
              </p>
            </header>
            <p className="rail-copy">
              <InlineMarkdown text={bookMap} onSelectTicker={onSelectTicker} />
            </p>
          </section>
        ) : null}

        {kpis.length ? (
          <section className="panel panel--rail" aria-labelledby="kpi-heading">
            <header className="panel__head">
              <h2 id="kpi-heading">Leading indicators</h2>
              <p className="panel__meta">Live KPIs mapped to holdings</p>
            </header>
            <ul className="rail-list">
              {kpis.map((k, i) => (
                <li key={i}>
                  <InlineMarkdown text={k} onSelectTicker={onSelectTicker} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {premarketNarrative ? (
          <section className="panel panel--rail" aria-labelledby="pm-note">
            <header className="panel__head">
              <h2 id="pm-note">Premarket note</h2>
            </header>
            <MarkdownBody
              content={stripMarkdownTables(premarketNarrative)}
              hideH1
            />
          </section>
        ) : null}

        {flowsNarrative ? (
          <section className="panel panel--rail" aria-labelledby="flow-note">
            <header className="panel__head">
              <h2 id="flow-note">Flow narrative</h2>
              <p className="panel__meta">Sector map &amp; bars at left</p>
            </header>
            <MarkdownBody content={stripMarkdownTables(flowsNarrative)} hideH1 />
          </section>
        ) : null}
      </aside>
    </div>
  );
}
