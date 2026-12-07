import { describe, expect, it } from "vitest";
import { isTrialHoneypotFilled, trialSchema } from "@/lib/trial-validation";

const booking = { full_name: "Test Player", phone: "+91 98765 43210", age: 20, preferred_date: "2026-12-10", consent: true };

describe("trial input protection", () => {
  it("detects a filled honeypot for silent discard", () => {
    const data = trialSchema.parse({ ...booking, website: "https://spam.invalid" });
    expect(isTrialHoneypotFilled(data)).toBe(true);
    expect(isTrialHoneypotFilled(trialSchema.parse(booking))).toBe(false);
  });
  it("normalizes phone formatting before duplicate and rate checks", () => {
    expect(trialSchema.parse(booking).phone).toBe("919876543210");
    expect(trialSchema.parse({ ...booking, phone: "919876543210" }).phone).toBe("919876543210");
  });
  it("keeps name, phone, age and real-calendar-date validation", () => {
    expect(trialSchema.safeParse({ ...booking, full_name: "A" }).success).toBe(false);
    expect(trialSchema.safeParse({ ...booking, phone: "--------" }).success).toBe(false);
    expect(trialSchema.safeParse({ ...booking, age: 2 }).success).toBe(false);
    expect(trialSchema.safeParse({ ...booking, preferred_date: "2026-02-31" }).success).toBe(false);
  });
});
describe("trial consent", () => {
  it("requires the parent/guardian consent box", () => {
    const { consent: _c, ...noConsent } = booking as typeof booking & { consent?: unknown };
    expect(trialSchema.safeParse(noConsent).success).toBe(false);
    expect(trialSchema.safeParse({ ...booking, consent: "on" }).success).toBe(true);
    expect(trialSchema.safeParse({ ...booking, consent: false }).success).toBe(false);
  });
});
