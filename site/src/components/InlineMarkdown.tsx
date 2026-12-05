"use client";

import type { ReactNode } from "react";

const PORTFOLIO_TICKERS = new Set([
  "UNH",
  "COST",
  "ODFL",
  "TSLA",
  "LEN",
  "PG",
  "HSY",
  "SPCX",
]);

type Props = {
  text: string;
  onSelectTicker?: (ticker: string) => void;
};

/**
 * Lightweight inline markdown renderer for card copy, bullets, and notes.
 * Safely renders [label](url), **bold**, *italic*, `code`, and optional clickable tickers.
 */
export function InlineMarkdown({ text, onSelectTicker }: Props) {
  if (!text) return null;
  return <>{renderInline(text, onSelectTicker, "r")}</>;
}

function renderInline(
  input: string,
  onSelectTicker: ((t: string) => void) | undefined,
  keyPrefix: string,
): ReactNode[] {
  // Match markdown links, bold, inline code, or single-asterisk italic
  const tokenRe =
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|(?<![*\w])\*([^*\n]+)\*(?!\*)/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(input)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        ...renderPlain(
          input.slice(lastIndex, match.index),
          onSelectTicker,
          `${keyPrefix}-p${idx++}`,
        ),
      );
    }

    if (match[1] && match[2]) {
      // [label](url)
      nodes.push(
        <a
          key={`${keyPrefix}-a${idx++}`}
          href={match[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-link"
        >
          {match[1]}
        </a>,
      );
    } else if (match[3]) {
      // **bold**
      nodes.push(
        <strong key={`${keyPrefix}-b${idx++}`}>
          {renderPlain(match[3], onSelectTicker, `${keyPrefix}-bp${idx}`)}
        </strong>,
      );
    } else if (match[4]) {
      // `code`
      nodes.push(
        <code key={`${keyPrefix}-c${idx++}`} className="inline-code">
          {match[4]}
        </code>,
      );
    } else if (match[5]) {
      // *italic*
      nodes.push(<em key={`${keyPrefix}-i${idx++}`}>{match[5]}</em>);
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    nodes.push(
      ...renderPlain(
        input.slice(lastIndex),
        onSelectTicker,
        `${keyPrefix}-tail`,
      ),
    );
  }

  return nodes;
}

function renderPlain(
  chunk: string,
  onSelectTicker: ((t: string) => void) | undefined,
  keyPrefix: string,
): ReactNode[] {
  if (!onSelectTicker || !chunk) return [chunk];

  const tickerRe = /\b(UNH|COST|ODFL|TSLA|LEN|PG|HSY|SPCX)\b/g;
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;

  while ((m = tickerRe.exec(chunk)) !== null) {
    if (m.index > last) out.push(chunk.slice(last, m.index));
    const ticker = m[1];
    if (PORTFOLIO_TICKERS.has(ticker)) {
      out.push(
        <button
          key={`${keyPrefix}-t${i++}`}
          type="button"
          className="ticker-inline-btn"
          onClick={() => onSelectTicker(ticker)}
          title={`Inspect ${ticker} in Names`}
        >
          {ticker}
        </button>,
      );
    } else {
      out.push(ticker);
    }
    last = m.index + m[0].length;
  }

  if (last < chunk.length) out.push(chunk.slice(last));
  return out;
}
