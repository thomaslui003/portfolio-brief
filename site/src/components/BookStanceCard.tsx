"use client";

import type { BookStance } from "@/lib/bookStance";
import { policyVerbClass } from "@/lib/format";
import { InlineMarkdown } from "./InlineMarkdown";

type Props = {
  stance: BookStance;
  onSelectTicker?: (ticker: string) => void;
  onOpenNote?: () => void;
};

/** Compact executive callout for the book-level portfolio recommendation. */
export function BookStanceCard({ stance, onSelectTicker, onOpenNote }: Props) {
  const verbClass = policyVerbClass(stance.verb);

  return (
    <aside className="stance-card" aria-labelledby="stance-card-heading">
      <div className="stance-card__top">
        <p className="stance-card__kicker" id="stance-card-heading">
          Book-level stance
        </p>
        <span className={`stance-card__verb ${verbClass}`}>{stance.verb}</span>
      </div>
      <p className="stance-card__body">
        <InlineMarkdown text={stance.body} onSelectTicker={onSelectTicker} />
      </p>
      {stance.why ? (
        <p className="stance-card__why">
          <span className="stance-card__label">Rationale</span>{" "}
          <InlineMarkdown text={stance.why} onSelectTicker={onSelectTicker} />
        </p>
      ) : null}
      {stance.falsifier ? (
        <p className="stance-card__falsifier">
          <span className="stance-card__label">Falsifier</span>{" "}
          <InlineMarkdown text={stance.falsifier} onSelectTicker={onSelectTicker} />
        </p>
      ) : null}
      {onOpenNote ? (
        <button type="button" className="stance-card__link-btn" onClick={onOpenNote}>
          Read full source note →
        </button>
      ) : null}
    </aside>
  );
}
