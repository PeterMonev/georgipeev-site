import { expect, it } from "vitest";
import { readLinks, readSections } from "./richText";

it("takes a long text apart into headings and paragraphs", () => {
  const sections = readSections("# Защо\nЗа да ви отговори.\n\nИ още нещо.\n\n# Докога\nЕдна година.");

  expect(sections).toEqual([
    { id: "1-zashto", title: "Защо", paragraphs: ["За да ви отговори.", "И още нещо."] },
    { id: "2-dokoga", title: "Докога", paragraphs: ["Една година."] },
  ]);
});

it("keeps what was written before the first heading", () => {
  expect(readSections("Само това.")).toEqual([{ id: "0", title: "", paragraphs: ["Само това."] }]);
});

it("finds the links in a paragraph", () => {
  expect(readLinks("През [формата](/contact) или [тук](https://www.cpdp.bg).")).toEqual([
    "През ",
    { text: "формата", to: "/contact" },
    " или ",
    { text: "тук", to: "https://www.cpdp.bg" },
    ".",
  ]);
});

it("makes no link out of an address that would run something", () => {
  expect(readLinks("[натисни](javascript:alert)")).toEqual(["[натисни](javascript:alert)"]);
});
