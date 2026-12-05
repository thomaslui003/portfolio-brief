import { cleanInlineMarkdown, extractSectionByNeedle, rawBullets } from "./md";

export type AttentionItem = {
  text: string;
  quiet: boolean;
};

export function extractAttention(md: string): AttentionItem[] {
  const body = extractSectionByNeedle(md, "what needs attention");
  if (!body) return [];
  return rawBullets(body).map((text) => {
    const plain = cleanInlineMarkdown(text);
    return {
      text,
      quiet: /^quiet/i.test(plain) || /no material/i.test(plain),
    };
  });
}

export function extractNonActions(md: string): string[] {
  return rawBullets(extractSectionByNeedle(md, "explicit non-action"));
}

/** Extract bullet list of changes vs yesterday (falls back to non-empty lines). */
export function extractDelta(md: string): string[] {
  const body = extractSectionByNeedle(md, "delta vs yesterday");
  if (!body) return [];
  const items = rawBullets(body);
  if (items.length) return items;
  return body
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export function extractQuestions(md: string): string[] {
  const body = extractSectionByNeedle(md, "open question");
  const numbered = [...body.matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].trim());
  if (numbered.length) return numbered;
  return rawBullets(body);
}

export function extractKpis(md: string): string[] {
  return rawBullets(extractSectionByNeedle(md, "leading indicator"));
}

export function extractHealth(md: string): string[] {
  return rawBullets(extractSectionByNeedle(md, "portfolio health"));
}

export function extractBookMap(md: string): string | null {
  const body = extractSectionByNeedle(md, "money flow");
  const line = /book map[:\s*]*([^\n]+)/i.exec(body);
  return line ? line[1].replace(/^\*\*\s*/, "").trim() : null;
}

export function extractRegime(md: string): string {
  return extractSectionByNeedle(md, "market regime");
}

export function extractPremarketNarrative(md: string): string {
  return extractSectionByNeedle(md, "us premarket");
}

export function extractFlowsNarrative(md: string): string {
  return extractSectionByNeedle(md, "money flow");
}
