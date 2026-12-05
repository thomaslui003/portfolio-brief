"use client";

import { useCallback, useEffect, useState } from "react";
import type { Brief } from "@/lib/briefs";
import type { CalendarEvent } from "@/lib/calendarEvents";
import type { HoldingsSnapshot } from "@/lib/holdings";
import type { RrgSnapshot } from "@/lib/rrg";
import { BriefToc } from "./BriefToc";
import { BookView } from "./BookView";
import { DecisionView } from "./DecisionView";
import { DeskHero } from "./DeskHero";
import { MarkdownBody } from "./MarkdownBody";
import { NamesView, type NamesFilter } from "./NamesView";
import { TapeView } from "./TapeView";
import {
  DESK_VIEWS,
  isDeskView,
  ViewSwitcher,
  type DeskViewId,
} from "./ViewSwitcher";

type Props = {
  kicker: string;
  brief: Brief;
  holdings: HoldingsSnapshot;
  events: CalendarEvent[];
  rrg?: RrgSnapshot | null;
  isArchive?: boolean;
  prevDate?: string | null;
  nextDate?: string | null;
  showTocOnNote?: boolean;
};

function viewFromHash(): DeskViewId {
  if (typeof window === "undefined") return "decision";
  const raw = window.location.hash.replace(/^#/, "").split("/")[0];
  return isDeskView(raw) ? raw : "decision";
}

export function BriefDesk({
  kicker,
  brief,
  holdings,
  events,
  rrg = null,
  isArchive = false,
  prevDate = null,
  nextDate = null,
  showTocOnNote = true,
}: Props) {
  const [view, setView] = useState<DeskViewId>("decision");
  const [namesFilter, setNamesFilter] = useState<NamesFilter>("all");
  const [focusTicker, setFocusTicker] = useState<string | null>(null);

  const change = useCallback((id: DeskViewId) => {
    setView(id);
    const url = `${window.location.pathname}${window.location.search}#${id}`;
    window.history.replaceState(null, "", url);
  }, []);

  useEffect(() => {
    setView(viewFromHash());
    const onHash = () => setView(viewFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Keyboard shortcuts: 1-5 to switch perspectives
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const match = DESK_VIEWS.find((v) => v.key === e.key);
      if (match) {
        e.preventDefault();
        change(match.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [change]);

  const handleSelectTicker = useCallback(
    (ticker: string) => {
      setNamesFilter("all");
      setFocusTicker(ticker);
      change("names");
    },
    [change],
  );

  const handleJumpToFilter = useCallback(
    (filter: "watch" | "underwater") => {
      setFocusTicker(null);
      setNamesFilter(filter);
      change("names");
    },
    [change],
  );

  const handleClearFocus = useCallback(() => {
    setFocusTicker(null);
  }, []);

  return (
    <>
      <DeskHero
        kicker={kicker}
        brief={brief}
        holdings={holdings}
        isArchive={isArchive}
        prevDate={prevDate}
        nextDate={nextDate}
        onJumpToFilter={handleJumpToFilter}
        onJumpToBook={() => change("book")}
      />

      <ViewSwitcher active={view} onChange={change} />

      <div className="desk-tabpanel" role="tabpanel">
        {view === "decision" ? (
          <DecisionView
            asOf={brief.date}
            stance={brief.bookStance}
            attention={brief.attention}
            suggestions={brief.suggestions}
            nonActions={brief.nonActions}
            delta={brief.delta}
            questions={brief.questions}
            events={events}
            onSelectTicker={handleSelectTicker}
            onOpenNote={() => change("note")}
          />
        ) : null}

        {view === "book" ? (
          <BookView
            holdings={holdings}
            ratings={brief.positionRatings}
            valuationBands={brief.valuationBands}
            valuationMethod={brief.valuationMethod}
            health={brief.health}
            onSelectTicker={handleSelectTicker}
          />
        ) : null}

        {view === "tape" ? (
          <TapeView
            asOf={brief.date}
            premarketTape={brief.premarketTape}
            sectorTape={brief.sectorTape}
            rrg={rrg}
            regime={brief.regime}
            premarketNarrative={brief.premarketNarrative}
            flowsNarrative={brief.flowsNarrative}
            bookMap={brief.bookMap}
            kpis={brief.kpis}
            onSelectTicker={handleSelectTicker}
          />
        ) : null}

        {view === "names" ? (
          <NamesView
            positions={holdings.positions}
            ratings={brief.positionRatings}
            notes={brief.positionNotes}
            valuationBands={brief.valuationBands}
            premarketTape={brief.premarketTape}
            initialFilter={namesFilter}
            focusTicker={focusTicker}
            onClearFocus={handleClearFocus}
          />
        ) : null}

        {view === "note" ? (
          <>
            {showTocOnNote ? <BriefToc sections={brief.sections} /> : null}
            <article className="panel">
              <MarkdownBody content={brief.content} />
            </article>
          </>
        ) : null}
      </div>
    </>
  );
}
