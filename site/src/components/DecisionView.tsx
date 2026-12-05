"use client";

import type { AttentionItem } from "@/lib/attention";
import type { BookStance } from "@/lib/bookStance";
import type { CalendarEvent } from "@/lib/calendarEvents";
import { daysBetween, fmtShortDate, policyVerbClass } from "@/lib/format";
import type { Suggestion } from "@/lib/suggestions";
import { BookStanceCard } from "./BookStanceCard";
import { InlineMarkdown } from "./InlineMarkdown";

type Props = {
  asOf: string;
  stance: BookStance | null;
  attention: AttentionItem[];
  suggestions: Suggestion[];
  nonActions: string[];
  delta: string[];
  questions: string[];
  events: CalendarEvent[];
  onSelectTicker?: (ticker: string) => void;
  onOpenNote?: () => void;
};

export function DecisionView({
  asOf,
  stance,
  attention,
  suggestions,
  nonActions,
  delta,
  questions,
  events,
  onSelectTicker,
  onOpenNote,
}: Props) {
  const focus = attention.filter((a) => !a.quiet);
  const quiet = attention.filter((a) => a.quiet);

  return (
    <div className="desk-grid">
      <div className="desk-grid__main">
        {stance ? (
          <BookStanceCard
            stance={stance}
            onSelectTicker={onSelectTicker}
            onOpenNote={onOpenNote}
          />
        ) : (
          <section className="panel">
            <p className="empty">Book stance appears after the next brief run.</p>
          </section>
        )}

        <section className="panel" aria-labelledby="attention-heading">
          <header className="panel__head">
            <h2 id="attention-heading">Needs attention</h2>
            <p className="panel__meta">
              Material items only — quiet names grouped below
            </p>
          </header>
          {focus.length ? (
            <ol className="attention-list">
              {focus.map((item, i) => (
                <li key={i}>
                  <InlineMarkdown
                    text={item.text}
                    onSelectTicker={onSelectTicker}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty">No material attention items in this brief.</p>
          )}
          {quiet.length ? (
            <p className="quiet-line">
              {quiet.map((q, i) => (
                <span key={i}>
                  {i > 0 ? " " : null}
                  <InlineMarkdown
                    text={q.text}
                    onSelectTicker={onSelectTicker}
                  />
                </span>
              ))}
            </p>
          ) : null}
        </section>

        <section className="panel" aria-labelledby="suggest-heading">
          <header className="panel__head">
            <h2 id="suggest-heading">Ranked suggestions</h2>
            <p className="panel__meta">Max 3 · policy verbs only · not orders</p>
          </header>
          {suggestions.length ? (
            <ol className="suggest-list">
              {suggestions.map((s) => (
                <li key={s.rank} className="suggest-card">
                  <div className="suggest-card__top">
                    <span className="suggest-card__rank mono">0{s.rank}</span>
                    <span
                      className={`stance-card__verb ${policyVerbClass(s.verb)}`}
                    >
                      {s.verb}
                    </span>
                    {s.confidence ? (
                      <span
                        className={`conf-pill conf-pill--${s.confidence.toLowerCase()}`}
                      >
                        {s.confidence} conf
                      </span>
                    ) : null}
                  </div>
                  <p className="suggest-card__title">
                    <InlineMarkdown
                      text={s.title}
                      onSelectTicker={onSelectTicker}
                    />
                  </p>
                  {s.body ? (
                    <p className="suggest-card__body">
                      <span className="suggest-card__label">Evidence</span>{" "}
                      <InlineMarkdown
                        text={s.body}
                        onSelectTicker={onSelectTicker}
                      />
                    </p>
                  ) : null}
                  {s.falsifier ? (
                    <p className="stance-card__falsifier">
                      <span className="stance-card__label">Falsifier</span>{" "}
                      <InlineMarkdown
                        text={s.falsifier}
                        onSelectTicker={onSelectTicker}
                      />
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty">No ranked suggestions parsed from this brief.</p>
          )}
        </section>
      </div>

      <aside className="desk-grid__rail">
        <section className="panel panel--rail" aria-labelledby="cal-heading">
          <header className="panel__head">
            <h2 id="cal-heading">Upcoming catalysts</h2>
            <p className="panel__meta">Next 21 days · from calendar.md</p>
          </header>
          {events.length ? (
            <ul className="cal-list">
              {events.slice(0, 8).map((e) => {
                const diff = e.startDate ? daysBetween(asOf, e.startDate) : null;
                const rel =
                  diff === 0
                    ? "Today"
                    : diff === 1
                      ? "1d"
                      : diff != null && diff > 1
                        ? `${diff}d`
                        : null;
                const isPortfolio = /^[A-Z]{2,5}$/.test(e.ticker) && e.ticker !== "MACRO";
                return (
                  <li key={`${e.date}-${e.ticker}-${e.event}`}>
                    <div className="cal-list__left">
                      <span className="cal-list__date mono">
                        {fmtShortDate(e.startDate ?? e.date)}
                      </span>
                      {rel ? (
                        <span
                          className={`cal-list__rel mono${diff != null && diff <= 3 ? " is-soon" : ""}`}
                        >
                          {rel}
                        </span>
                      ) : null}
                    </div>
                    <div className="cal-list__body">
                      {isPortfolio && onSelectTicker ? (
                        <button
                          type="button"
                          className="cal-list__ticker ticker-inline-btn"
                          onClick={() => onSelectTicker(e.ticker)}
                        >
                          {e.ticker}
                        </button>
                      ) : (
                        <span className="cal-list__tag">{e.ticker}</span>
                      )}{" "}
                      <span>{e.event}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="empty">No upcoming catalysts in the next 21 days.</p>
          )}
        </section>

        {delta.length ? (
          <section className="panel panel--rail" aria-labelledby="delta-heading">
            <header className="panel__head">
              <h2 id="delta-heading">Delta vs yesterday</h2>
            </header>
            <ul className="rail-list">
              {delta.map((item, i) => (
                <li key={i}>
                  <InlineMarkdown
                    text={item}
                    onSelectTicker={onSelectTicker}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {nonActions.length ? (
          <section className="panel panel--rail" aria-labelledby="non-heading">
            <header className="panel__head">
              <h2 id="non-heading">Do not act on</h2>
            </header>
            <ul className="rail-list">
              {nonActions.map((n, i) => (
                <li key={i}>
                  <InlineMarkdown text={n} onSelectTicker={onSelectTicker} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {questions.length ? (
          <section className="panel panel--rail" aria-labelledby="q-heading">
            <header className="panel__head">
              <h2 id="q-heading">Open questions</h2>
            </header>
            <ol className="rail-list rail-list--num">
              {questions.map((q, i) => (
                <li key={i}>
                  <InlineMarkdown text={q} onSelectTicker={onSelectTicker} />
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
