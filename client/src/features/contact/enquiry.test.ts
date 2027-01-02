import { describe, expect, it } from "vitest";
import type { Lang } from "../../api/types";
import { FIRST_WORDS } from "../../site/siteContext";
import type { Say } from "../../site/useWords";
import { check, empty, toInput, type Values } from "./enquiry";

const say = (lang: Lang): Say => (key) => FIRST_WORDS[key][lang];

const now = new Date("2027-05-09T18:00:00Z");
const asked: Values = {
  ...empty,
  name: "Мария",
  email: "maria@example.test",
  message: "Сватба с двеста души край морето.",
};

describe("the day being asked about", () => {
  it.each([
    ["", false],
    // The evening it is asked on, and everything after it.
    ["2027-05-09", false],
    ["2028-01-01", false],
    ["2027-05-08", true],
    // What the field says while the year is being typed, and one digit later.
    ["0202-05-09", true],
    ["20277-05-09", true],
  ])("%s", (eventDate, isWrong) => {
    expect("eventDate" in check({ ...asked, eventDate }, "bg", now)).toBe(isWrong);
  });
});

it("keeps the chosen occasion when the language changes", () => {
  const wedding = { ...asked, occasion: 0 };
  expect(toInput(wedding, say("bg")).message).toBe(`Сватба.\n${asked.message}`);
  expect(toInput(wedding, say("en")).message).toBe(`A wedding.\n${asked.message}`);
  expect(toInput(asked, say("en")).message).toBe(asked.message);
});
