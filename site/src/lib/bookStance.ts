import { cleanInlineMarkdown, extractSectionByNeedle } from "./md";
import { slugify } from "./slugify";

export type BookStance = {
  verb: string;
  /** Short so-what line for the decision card (may include inline markdown). */
  body: string;
  /** Optional plain-language "Why" explanation if present. */
  why: string | null;
  falsifier: string | null;
  sectionId: string;
};

const VERBS = ["Watch", "Review", "Consider", "Hold policy"] as const;

/**
 * Pull the book-level portfolio recommendation for a site callout card.
 * Prefers the opening stance sentence — not the full evidence dump.
 */
export function extractBookStance(md: string): BookStance | null {
  const section = extractSectionByNeedle(md, "portfolio recommendation");
  if (!section) return null;

  let text = section.trim();
  if (!text) return null;

  let verb = "Hold policy";
  const bracket = /\*\*\[([^\]]+)\]\*\*/.exec(text) ?? /\[([^\]]+)\]/.exec(text);
  if (bracket) {
    verb = bracket[1].trim();
    text = text.replace(bracket[0], "").trim();
  } else {
    for (const v of VERBS) {
      if (text.toLowerCase().startsWith(v.toLowerCase())) {
        verb = v;
        break;
      }
    }
  }

  text = text.replace(/\n+/g, " ").replace(/\s+/g, " ").trim();

  let falsifier: string | null = null;
  const fal = /(?:\*\*)?Falsifiers?:(?:\*\*)?\s*([\s\S]+?)(?=\s+(?:\*\*)?Sleeve tilt:|$)/i.exec(text);
  if (fal) {
    falsifier = fal[1].trim().replace(/\s*\.\s*$/, ".") || null;
  } else {
    const fal2 = /What would change[^:]*:\s*([^.]+\.)/i.exec(text);
    if (fal2) falsifier = fal2[1].trim();
  }

  let why: string | null = null;
  const whyMatch = /(?:\*\*)?Why(?:\s*\([^)]*\))?[:—–]\s*(?:\*\*)?\s*([\s\S]+?)(?=\s+(?:\*\*)?(?:Falsifiers?:|Sleeve tilt:|What would change)|$)/i.exec(text);
  if (whyMatch) {
    why = whyMatch[1].trim();
  }

  // Cut the evidence dump — keep the stance clause before "Evidence:" / "Why" / "Falsifier".
  const cutAt = text.search(/\b(?:\*\*)?(?:Evidence:|Why\s*[:(—–]|Falsifiers?:)/i);
  let body = (cutAt > 20 ? text.slice(0, cutAt) : text).trim();
  if (cleanInlineMarkdown(body).length > 320) {
    const sentence = body.match(/^[\s\S]{40,320}?[.!]/);
    if (sentence) body = sentence[0];
  }
  body = body.replace(/[—–]\s*$/, "").trim();
  // Capitalize first visible character without breaking leading **bold**
  if (body.startsWith("**")) {
    body = `**${body.charAt(2).toUpperCase()}${body.slice(3)}`;
  } else if (body) {
    body = body.charAt(0).toUpperCase() + body.slice(1);
  }

  if (!cleanInlineMarkdown(body)) return null;

  return {
    verb,
    body,
    why,
    falsifier,
    sectionId: slugify("Portfolio recommendation (book-level)"),
  };
}
