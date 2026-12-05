import type { Metadata } from "next";
import { BriefDesk } from "@/components/BriefDesk";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getAdjacentBriefDates, getLatestBrief } from "@/lib/briefs";
import { getHoldings, getRrgSnapshot, getUpcomingEvents } from "@/lib/loadBook";

export const metadata: Metadata = {
  title: "Latest",
};

export default function HomePage() {
  const brief = getLatestBrief();
  const holdings = getHoldings();
  const date = brief?.date ?? "2026-08-13";
  const events = getUpcomingEvents(date);
  const rrg = brief ? getRrgSnapshot(brief.date) : null;
  const adjacent = brief ? getAdjacentBriefDates(brief.date) : { prev: null, next: null };

  return (
    <>
      <SiteHeader active="latest" />
      <main className="shell">
        {brief ? (
          <BriefDesk
            kicker="Daily dual-analyst desk"
            brief={brief}
            holdings={holdings}
            events={events}
            rrg={rrg}
            prevDate={adjacent.prev}
            nextDate={adjacent.next}
          />
        ) : (
          <>
            <section className="hero">
              <p className="hero__kicker">Daily dual-analyst desk</p>
              <h1>Portfolio brief</h1>
              <p className="hero__meta">No brief published yet</p>
            </section>
            <article className="panel">
              <p className="empty">
                Run the weekday automation (or a manual AGENTS.md pass) to publish
                the first report under <code>reports/</code>.
              </p>
            </article>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
