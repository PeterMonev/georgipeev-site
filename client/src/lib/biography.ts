import { toParagraphs } from "./paragraphs";

/**
 * How the biography is written down, and how it is read.
 *
 * It is one field of plain text in the admin, and stays one. Three habits that
 * anybody typing would fall into by themselves are understood:
 *
 *   # The beginning          a heading
 *   2019 – The Voice          a year and what happened in it, one to a line
 *   Born: Burgas, 1993        a fact, one to a line, before the first heading
 *
 * Everything else is a paragraph, and a text with none of this in it is shown
 * as the paragraphs it is.
 */
export type Fact = { label: string; value: string };
export type Year = { when: string; what: string };
export type Block = { kind: "words"; text: string } | { kind: "years"; years: Year[] };
export type Chapter = { heading: string | null; blocks: Block[] };
export type BiographyParts = { lead: string; facts: Fact[]; chapters: Chapter[] };

const HEADING = /^#+\s*(.+)$/;
const YEAR = /^(\d{4}(?:\s*[–-]\s*(?:\d{4}|…|\.{3}))?)\s*(?:[–—:-])\s*(\S.*)$/;
/** A label is a word or three. Longer than that, it is a sentence with a colon in it. */
const FACT = /^([^:.]{2,24}):\s+(\S.*)$/;

/** Every line of it, or nothing: one that does not fit makes it a paragraph. */
function everyLine<T>(text: string, read: (line: string) => T | null): T[] | null {
  const lines = text.split("\n").map((line) => read(line.trim()));
  return lines.every((line) => line !== null) ? lines : null;
}

const toYear = (line: string): Year | null => {
  const found = YEAR.exec(line);
  return found && { when: found[1].replace(/\s*[–-]\s*/, " – "), what: found[2] };
};

const toFact = (line: string): Fact | null => {
  const found = FACT.exec(line);
  return found && { label: found[1], value: found[2] };
};

export function readBiography(text: string): BiographyParts {
  const chapters: Chapter[] = [];
  const facts: Fact[] = [];
  let lead = "";

  // A heading is a line, and what follows it may be written right under it.
  const pieces = toParagraphs(text.replace(/\r/g, "").replace(/^(#.*)$/gm, "\n$1\n"));

  for (const piece of pieces) {
    const heading = HEADING.exec(piece);
    if (heading !== null) {
      chapters.push({ heading: heading[1].trim(), blocks: [] });
      continue;
    }

    if (chapters.length === 0) {
      if (lead === "") {
        lead = piece;
        continue;
      }
      const found = facts.length === 0 ? everyLine(piece, toFact) : null;
      if (found !== null && found.length > 1) {
        facts.push(...found);
        continue;
      }
      chapters.push({ heading: null, blocks: [] });
    }

    const years = everyLine(piece, toYear);
    chapters.at(-1)!.blocks.push(years === null ? { kind: "words", text: piece } : { kind: "years", years });
  }

  return { lead, facts, chapters };
}
