import { describe, expect, it } from "vitest";
import { daysUntilDue, monthsPracticing, nextDueDate } from "@/lib/fees";

describe("fees", () => {
  it("fee is due 30 days after joining when never paid", () => {
    expect(nextDueDate("2026-01-01", null)).toBe("2026-01-31");
  });
  it("fee is due 30 days after the last payment", () => {
    expect(nextDueDate("2026-01-01", "2026-03-10")).toBe("2026-04-09");
  });
  it("counts overdue days as negative", () => {
    expect(daysUntilDue("2026-01-01", null, "2026-02-03")).toBe(-3);
  });
  it("counts completed 30-day months of practice", () => {
    expect(monthsPracticing("2026-01-01", "2026-01-30")).toBe(0);
    expect(monthsPracticing("2026-01-01", "2026-03-02")).toBe(2);
  });
});
