import { describe, expect, it } from "vitest";
import { readBiography } from "./biography";

describe("readBiography", () => {
  it("reads the lead, the facts, the headings and the years", () => {
    const read = readBiography(
      "Певец от Бургас.\n\nРоден: 1993, Бургас\nГлас: тенор\n\n# Началото\n\nПървият абзац.\n\nВторият.\n\n# Сцената\n\n2012 – Солист в „Deja Vu“.\n2017 – 2021 – „Нощ на звездите“.",
    );

    expect(read.lead).toBe("Певец от Бургас.");
    expect(read.facts).toEqual([
      { label: "Роден", value: "1993, Бургас" },
      { label: "Глас", value: "тенор" },
    ]);
    expect(read.chapters.map((chapter) => chapter.heading)).toEqual(["Началото", "Сцената"]);
    expect(read.chapters[0].blocks).toHaveLength(2);
    expect(read.chapters[1].blocks).toEqual([
      {
        kind: "years",
        years: [
          { when: "2012", what: "Солист в „Deja Vu“." },
          { when: "2017 – 2021", what: "„Нощ на звездите“." },
        ],
      },
    ]);
  });

  it("leaves a text with nothing of this in it as the paragraphs it is", () => {
    const read = readBiography("Пее от дете.\n\nПрез 2012 г. отива в София. Тогава започва всичко.\n\nИ пее още.");

    expect(read.lead).toBe("Пее от дете.");
    expect(read.facts).toEqual([]);
    expect(read.chapters).toEqual([
      {
        heading: null,
        blocks: [
          { kind: "words", text: "През 2012 г. отива в София. Тогава започва всичко." },
          { kind: "words", text: "И пее още." },
        ],
      },
    ]);
  });

  it("takes a list of years only when every line is one", () => {
    const [chapter] = readBiography("Начало.\n\n2012 – Солист.\nи още нещо").chapters;

    expect(chapter.blocks[0].kind).toBe("words");
  });

  it("does not mind a heading with no empty line around it, or Windows line ends", () => {
    const read = readBiography("Начало.\r\n# Групите\r\nRock Up.\r\n");

    expect(read.lead).toBe("Начало.");
    expect(read.chapters).toEqual([{ heading: "Групите", blocks: [{ kind: "words", text: "Rock Up." }] }]);
  });

  it("is empty for an empty text", () => {
    expect(readBiography(" \n ")).toEqual({ lead: "", facts: [], chapters: [] });
  });
});
