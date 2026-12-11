import { describe, expect, it } from "vitest";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";

const TURF_WA_MSG =
  "Hi Coach Pravin, I'd like to book the turf at NextGen Cricket Academy. Please let me know the availability and pricing.";

describe("turf page config", () => {
  it("whatsapp link is a valid wa.me URL", () => {
    const link = whatsappLink(TURF_WA_MSG);
    expect(link).toMatch(/^https:\/\/wa\.me\//);
    expect(link).toContain(ACADEMY.whatsappNumber);
  });

  it("coachEmail contains the academy email", () => {
    expect(ACADEMY.coachEmail).toBe("nextgencricketacademy@gmail.com");
  });

  it("mailto link contains the coach email", () => {
    const mailto = `mailto:${ACADEMY.coachEmail}`;
    expect(mailto).toContain(ACADEMY.coachEmail);
    expect(ACADEMY.coachEmail).toMatch(/@/);
  });
});
