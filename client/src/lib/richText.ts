import { toParagraphs } from "./paragraphs";
import { slugify } from "./slugify";

/**
 * A long text as it is typed in the admin: a line beginning with # is a
 * heading, an empty line begins a paragraph, and [words](address) is a link.
 */
export type Section = { id: string; title: string; paragraphs: string[] };
export type Piece = string | { text: string; to: string };

/** Only to a page of this site or to another one: nothing that runs. */
const LINK = /\[([^\]]+)\]\((\/[^)\s]*|https?:\/\/[^)\s]+)\)/;

export function readSections(text: string): Section[] {
  const sections: Section[] = [];

  for (const piece of toParagraphs(text.replace(/\r/g, "").replace(/^(#.*)$/gm, "\n$1\n"))) {
    const heading = /^#+\s*(.+)$/.exec(piece)?.[1].trim();
    if (heading !== undefined) {
      // With its number, because two headings may be the same.
      sections.push({ id: `${sections.length + 1}-${slugify(heading)}`, title: heading, paragraphs: [] });
      continue;
    }
    if (sections.length === 0) sections.push({ id: "0", title: "", paragraphs: [] });
    sections.at(-1)!.paragraphs.push(piece);
  }

  return sections;
}

export function readLinks(paragraph: string): Piece[] {
  const pieces: Piece[] = [];
  let rest = paragraph;

  for (let found = LINK.exec(rest); found !== null; found = LINK.exec(rest)) {
    if (found.index > 0) pieces.push(rest.slice(0, found.index));
    pieces.push({ text: found[1], to: found[2] });
    rest = rest.slice(found.index + found[0].length);
  }

  return rest === "" ? pieces : [...pieces, rest];
}
