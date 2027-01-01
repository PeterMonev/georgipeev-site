/**
 * Splits on blank lines and drops the empty pieces a stray newline leaves.
 *
 * Blank lines separate paragraphs, the way the text is typed in the admin.
 * Rendering it as HTML would mean trusting a field with the page it is shown
 * on; this cannot be anything but text.
 */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "");
}
