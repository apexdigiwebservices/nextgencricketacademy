import { describe, expect, it } from "vitest";
import { enrollSchema, unseenCount, whatsappDigits } from "@/lib/enrollment";

const base = { full_name: "Test Student", phone: "98765 43210", consent: true };

describe("enrollment", () => {
  it("requires name, valid phone and consent", () => {
    expect(enrollSchema.safeParse(base).success).toBe(true);
    expect(enrollSchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(enrollSchema.safeParse({ ...base, phone: "" }).success).toBe(false);
    expect(enrollSchema.safeParse({ ...base, phone: "abc" }).success).toBe(false);
    expect(enrollSchema.safeParse({ ...base, full_name: "A" }).success).toBe(false);
  });
  it("prefixes 91 only to exactly 10-digit numbers for WhatsApp", () => {
    expect(whatsappDigits("98765 43210")).toBe("919876543210");
    expect(whatsappDigits("+91 98765 43210")).toBe("919876543210");
    expect(whatsappDigits("4412345678901")).toBe("4412345678901");
  });
  it("counts only unseen enrollments", () => {
    expect(unseenCount([{ enrollment_seen: false }, { enrollment_seen: true }, { enrollment_seen: false }])).toBe(2);
  });
});
