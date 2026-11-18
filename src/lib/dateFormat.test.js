import { describe, expect, it } from "vitest";
import { formatFinnishDate, formatFinnishDateList } from "./dateFormat.js";

describe("formatFinnishDate", () => {
  it("shows an ISO calendar date in Finnish day-month-year order", () => {
    expect(formatFinnishDate("2026-11-12")).toBe("12.11.2026");
  });

  it("does not alter the calendar day of a date-only value", () => {
    expect(formatFinnishDate("2026-01-01")).toBe("01.01.2026");
  });

  it("formats a list without changing its stored values", () => {
    expect(formatFinnishDateList(["2026-10-24", "2026-10-25"])).toBe("24.10.2026, 25.10.2026");
  });
});
