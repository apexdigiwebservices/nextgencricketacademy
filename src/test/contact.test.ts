import { describe, expect, it } from "vitest";
import { buildContactWhatsAppText, contactSchema } from "@/lib/contact";

describe("contact WhatsApp builder", () => {
  it("builds message with name and question", () => {
    expect(buildContactWhatsAppText("Rahul", "What are the timings?")).toBe(
      "Hi Coach Pravin, I'm Rahul. What are the timings?",
    );
  });
  it("appends phone when provided", () => {
    expect(buildContactWhatsAppText("Rahul", "What are the timings?", "+91 98765 43210")).toBe(
      "Hi Coach Pravin, I'm Rahul. What are the timings? (My number: +91 98765 43210)",
    );
  });
  it("omits phone line when not provided", () => {
    expect(buildContactWhatsAppText("Priya", "Can I join mid-month?")).not.toContain("My number");
  });
});

describe("contact form validation", () => {
  const valid = { name: "Rahul", question: "What are the timings at the academy?" };
  it("accepts valid input without phone", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });
  it("accepts valid input with phone", () => {
    expect(contactSchema.safeParse({ ...valid, phone: "+91 98765 43210" }).success).toBe(true);
  });
  it("rejects name shorter than 2 characters", () => {
    expect(contactSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
  });
  it("rejects question shorter than 5 characters", () => {
    expect(contactSchema.safeParse({ ...valid, question: "Hi?" }).success).toBe(false);
  });
  it("rejects question longer than 500 characters", () => {
    expect(contactSchema.safeParse({ ...valid, question: "A".repeat(501) }).success).toBe(false);
  });
  it("accepts missing phone as optional", () => {
    const { phone: _p, ...noPhone } = { ...valid, phone: undefined };
    expect(contactSchema.safeParse(noPhone).success).toBe(true);
  });
});
