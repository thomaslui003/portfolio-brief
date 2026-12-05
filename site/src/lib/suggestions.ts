import { cleanInlineMarkdown, extractSectionByNeedle } from "./md";

export type Suggestion = {
  rank: number;
  verb: string;
  title: string;
  body: string;
  confidence: string | null;
  falsifier: string | null;
};

/**
 * Parse numbered ranked suggestions.
 * Preserves inline markdown (*italic*, **bold**, [links](url)) for rich rendering.
 */
export function extractSuggestions(md: string): Suggestion[] {
  const body = extractSectionByNeedle(md, "ranked suggestion");
  if (!body) return [];

  const chunks = body.split(/(?=^\d+\.\s+)/m).filter((c) => /^\d+\.\s+/.test(c.trim()));
  const out: Suggestion[] = [];

  for (const chunk of chunks) {
    const rank = Number(/^(\d+)\./.exec(chunk.trim())?.[1] ?? out.length + 1);
    let text = chunk.trim().replace(/^\d+\.\s+/, "");

    let verb = "Hold policy";
    const bracket = /\*\*\[([^\]]+)\]\*\*/.exec(text) ?? /^\[([^\]]+)\]/.exec(text);
    if (bracket) {
      verb = bracket[1].trim();
      text = text.replace(bracket[0], "").trim();
    }

    let confidence: string | null = null;
    const conf = /(?:\*\*)?Confidence:(?:\*\*)?\s*\*?\*?([^*\n.]+)\*?\*?\.?/i.exec(text);
    if (conf) {
      confidence = cleanInlineMarkdown(conf[1]);
      text = text.replace(conf[0], " ").trim();
    }

    let falsifier: string | null = null;
    const fal = /(?:\*\*)?Falsifier:(?:\*\*)?\s*([\s\S]+)$/i.exec(text);
    if (fal) {
      falsifier = fal[1].replace(/\s+/g, " ").trim();
      text = text.slice(0, fal.index).trim();
    }

    text = text
      .replace(/\s+/g, " ")
      .replace(/\s+\./g, ".")
      .replace(/\.{2,}/g, ".")
      .trim();

    const evidenceIdx = text.search(/\b(?:\*\*)?Evidence:(?:\*\*)?/i);
    let title = text;
    let rest = "";
    if (evidenceIdx >= 0) {
      title = text.slice(0, evidenceIdx).trim().replace(/[.;]\s*$/, "");
      rest = text
        .slice(evidenceIdx)
        .replace(/^(?:\*\*)?Evidence:(?:\*\*)?\s*/i, "")
        .trim();
    } else {
      const cut = text.split(/(?<=[.!?])\s+/)[0] ?? text;
      title = cut;
      rest = text.slice(cut.length).trim();
    }

    out.push({
      rank,
      verb,
      title: cleanInlineMarkdown(title).replace(/[.;]\s*$/, ""),
      body: rest,
      confidence,
      falsifier,
    });
  }

  return out.slice(0, 3);
}
