import { describe, expect, it } from "vitest";
import { fromSofiaLocal, toSofiaLocal } from "./sofiaTime";

describe("the clock in Sofia", () => {
  it("is two hours ahead of UTC in winter and three in summer", () => {
    expect(fromSofiaLocal("2026-12-05T19:30")).toBe("2026-12-05T17:30:00.000Z");
    expect(fromSofiaLocal("2026-07-05T19:30")).toBe("2026-07-05T16:30:00.000Z");
  });

  // The clocks change at three in the morning on a Sunday, which is exactly
  // when a Saturday night is ending.
  it.each([
    "2027-03-28T00:30",
    "2027-03-28T01:30",
    "2027-03-28T02:30",
    "2027-03-28T04:30",
    "2027-10-31T00:30",
    "2027-10-31T02:30",
    "2027-10-31T04:30",
  ])("gives back what was typed on the night the clocks change: %s", (typed) => {
    expect(toSofiaLocal(fromSofiaLocal(typed)!)).toBe(typed);
  });

  // What a date field says while 2027 is being typed into it, and after one
  // digit too many. Each of these used to take the whole page down.
  it.each(["0002", "0020", "0202", "20277", ""])("waits while the year is only \"%s\"", (year) => {
    expect(fromSofiaLocal(`${year}-05-09T00:00`)).toBeNull();
  });
});
