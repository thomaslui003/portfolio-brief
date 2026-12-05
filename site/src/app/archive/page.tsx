import type { Metadata } from "next";
import { ArchiveBrowser } from "@/components/ArchiveBrowser";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { listArchive } from "@/lib/briefs";

export const metadata: Metadata = {
  title: "Archive",
};

export default function ArchivePage() {
  const items = listArchive();

  return (
    <>
      <SiteHeader active="archive" />
      <main className="shell">
        <section className="hero">
          <p className="hero__kicker">Document archive</p>
          <h1>Brief archive</h1>
          <p className="hero__meta">
            {items.length} dated report{items.length === 1 ? "" : "s"} · source{" "}
            <code className="inline-code">reports/</code>
          </p>
        </section>
        {items.length === 0 ? (
          <section className="panel">
            <p className="empty">No dated reports yet.</p>
          </section>
        ) : (
          <ArchiveBrowser items={items} />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
