import { describe, expect, it } from "vitest";
import { check, empty, occasions, toInput, type Values } from "./enquiry";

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
  expect(toInput(wedding, "bg").message).toBe(`${occasions.bg[0]}.\n${asked.message}`);
  expect(toInput(wedding, "en").message).toBe(`${occasions.en[0]}.\n${asked.message}`);
  expect(toInput(asked, "en").message).toBe(asked.message);
});
