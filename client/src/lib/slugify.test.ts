import { describe, expect, it } from "vitest";
import { slugify, suggestSlug } from "./slugify";

describe("addresses made from Bulgarian", () => {
  it("writes the letters the way road signs do", () => {
    expect(slugify("Стара Загора")).toBe("stara-zagora");
    expect(slugify("Щастие, жега и чай")).toBe("shtastie-zhega-i-chay");
  });

  it("keeps nothing but letters, digits and single dashes", () => {
    expect(slugify("  „Азарян“ — зала №2!  ")).toBe("azaryan-zala-2");
    expect(slugify("Café Één")).toBe("cafe-een");
  });

  it("suggests the date and the city", () => {
    expect(suggestSlug("2026-12-05T19:30", "Бургас")).toBe("2026-12-05-burgas");
    expect(suggestSlug("2026-12-05T19:30", "")).toBe("2026-12-05");
  });
});
