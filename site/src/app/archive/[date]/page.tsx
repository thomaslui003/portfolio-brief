import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BriefDesk } from "@/components/BriefDesk";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import {
  getAdjacentBriefDates,
  getBriefBySlug,
  listBriefDates,
} from "@/lib/briefs";
import { getHoldings, getRrgSnapshot, getUpcomingEvents } from "@/lib/loadBook";

type Props = { params: Promise<{ date: string }> };

export function generateStaticParams() {
  return listBriefDates().map((date) => ({ date }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  const brief = getBriefBySlug(date);
  return { title: brief?.title ?? date };
}

export default async function ArchiveDatePage({ params }: Props) {
  const { date } = await params;
  const brief = getBriefBySlug(date);
  if (!brief) notFound();
  const holdings = getHoldings();
  const events = getUpcomingEvents(brief.date);
  const rrg = getRrgSnapshot(brief.date);
  const adjacent = getAdjacentBriefDates(brief.date);

  return (
    <>
      <SiteHeader active="archive" />
      <main className="shell">
        <BriefDesk
          kicker="Archived note"
          brief={brief}
          holdings={holdings}
          events={events}
          rrg={rrg}
          isArchive
          prevDate={adjacent.prev}
          nextDate={adjacent.next}
        />
      </main>
      <SiteFooter />
    </>
  );
}
