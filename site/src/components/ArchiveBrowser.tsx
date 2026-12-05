"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { BriefMeta } from "@/lib/briefs";
import { fmtDateReadable, fmtMonthYear, policyVerbClass } from "@/lib/format";

type Props = {
  items: BriefMeta[];
};

export function ArchiveBrowser({ items }: Props) {
  const [query, setQuery] = useState("");
  const [stanceFilter, setStanceFilter] = useState<string>("all");

  const stances = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (!item.stanceVerb) continue;
      counts.set(item.stanceVerb, (counts.get(item.stanceVerb) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (stanceFilter !== "all" && item.stanceVerb !== stanceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.date.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.stanceVerb ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, query, stanceFilter]);

  const grouped = useMemo(() => {
    const groups: { month: string; entries: BriefMeta[] }[] = [];
    const map = new Map<string, BriefMeta[]>();
    for (const item of filtered) {
      const month = fmtMonthYear(item.date);
      let list = map.get(month);
      if (!list) {
        list = [];
        map.set(month, list);
        groups.push({ month, entries: list });
      }
      list.push(item);
    }
    return groups;
  }, [filtered]);

  return (
    <div className="desk-stack">
      <div className="archive-controls panel">
        <div className="archive-search-wrap">
          <svg
            className="archive-search__icon"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="search"
            className="archive-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ticker, catalyst, date (e.g. FOMC, LEN, 2026-11)…"
            aria-label="Search archived briefs"
          />
          {query ? (
            <button
              type="button"
              className="archive-search__clear"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              Clear
            </button>
          ) : null}
        </div>

        <div className="filter-bar" role="group" aria-label="Filter by book stance">
          <button
            type="button"
            className={`filter-chip${stanceFilter === "all" ? " is-active" : ""}`}
            onClick={() => setStanceFilter("all")}
          >
            All <span className="filter-chip__count">{items.length}</span>
          </button>
          {stances.map(([verb, count]) => (
            <button
              key={verb}
              type="button"
              className={`filter-chip${stanceFilter === verb ? " is-active" : ""}`}
              onClick={() => setStanceFilter(verb)}
            >
              {verb} <span className="filter-chip__count">{count}</span>
            </button>
          ))}
        </div>

        <p className="archive-results-meta">
          Showing <strong>{filtered.length}</strong> of {items.length} dated brief
          {items.length === 1 ? "" : "s"}
        </p>
      </div>

      {grouped.length === 0 ? (
        <section className="panel">
          <p className="empty">No briefs match that filter. Try clearing search or selecting All.</p>
        </section>
      ) : (
        grouped.map((group) => (
          <section key={group.month} className="panel archive-group">
            <header className="panel__head panel__head--row">
              <h2>{group.month}</h2>
              <span className="panel__meta">
                {group.entries.length} report{group.entries.length === 1 ? "" : "s"}
              </span>
            </header>
            <ul className="archive-list">
              {group.entries.map((item) => (
                <li key={item.slug}>
                  <Link href={`/archive/${item.slug}/`} className="archive-card">
                    <div className="archive-card__meta">
                      <span className="archive-card__date mono">{item.date}</span>
                      <span className="archive-card__weekday">
                        {fmtDateReadable(item.date).split(",")[0]}
                      </span>
                    </div>
                    <div className="archive-card__body">
                      <div className="archive-card__top">
                        {item.stanceVerb ? (
                          <span
                            className={`stance-card__verb ${policyVerbClass(item.stanceVerb)}`}
                          >
                            {item.stanceVerb}
                          </span>
                        ) : null}
                        {item.watchCount > 0 ? (
                          <span className="archive-card__watch">
                            {item.watchCount} watch/review
                          </span>
                        ) : null}
                      </div>
                      <p className="archive-card__summary">{item.summary}</p>
                    </div>
                    <span className="archive-card__arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
