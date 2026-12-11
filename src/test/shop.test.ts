import { describe, expect, it } from "vitest";
import {
  buildOrderWhatsappMessage,
  orderWhatsappLink,
  formatInr,
  placeOrderSchema,
  ORDER_CONSENT_ERROR,
} from "@/lib/shop-validation";

describe("formatInr", () => {
  it("formats whole rupees with Indian locale", () => {
    expect(formatInr(1200)).toMatch(/1,200/);
    expect(formatInr(0)).toMatch(/0/);
    expect(formatInr(100000)).toMatch(/1,00,000/);
  });
});

describe("placeOrderSchema", () => {
  const validInput = {
    customer_name: "Rahul Sharma",
    phone: "9876543210",
    note: "",
    items: [{ product_id: "123e4567-e89b-42d3-a456-556642440000", qty: 2 }],
    consent: true,
  };

  it("accepts valid input", () => {
    const result = placeOrderSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("rejects empty name", () => {
    const result = placeOrderSchema.safeParse({ ...validInput, customer_name: "A" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid phone", () => {
    const result = placeOrderSchema.safeParse({ ...validInput, phone: "abc" });
    expect(result.success).toBe(false);
  });

  it("rejects consent = false", () => {
    const result = placeOrderSchema.safeParse({ ...validInput, consent: false });
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = result.error.issues.map((i) => i.message).join(" ");
      expect(msg).toContain(ORDER_CONSENT_ERROR);
    }
  });

  it("rejects empty items array", () => {
    const result = placeOrderSchema.safeParse({ ...validInput, items: [] });
    expect(result.success).toBe(false);
  });

  it("rejects qty over 20", () => {
    const result = placeOrderSchema.safeParse({
      ...validInput,
      items: [{ product_id: "00000000-0000-0000-0000-000000000001", qty: 21 }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects qty 0", () => {
    const result = placeOrderSchema.safeParse({
      ...validInput,
      items: [{ product_id: "00000000-0000-0000-0000-000000000001", qty: 0 }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects note over 500 chars", () => {
    const result = placeOrderSchema.safeParse({ ...validInput, note: "x".repeat(501) });
    expect(result.success).toBe(false);
  });
});

describe("buildOrderWhatsappMessage", () => {
  const params = {
    orderNo: "NG-1001",
    customerName: "Test Customer",
    phone: "9876543210",
    items: [
      { product_id: "abc", name: "Cricket Bat", price_inr: 2500, qty: 1 },
      { product_id: "def", name: "Cricket Ball", price_inr: 300, qty: 3 },
    ],
    total: 3400,
    note: "Size 6 bat please",
  };

  it("includes the order number", () => {
    const msg = buildOrderWhatsappMessage(params);
    expect(msg).toContain("NG-1001");
  });

  it("includes customer name and phone", () => {
    const msg = buildOrderWhatsappMessage(params);
    expect(msg).toContain("Test Customer");
    expect(msg).toContain("9876543210");
  });

  it("includes each item with quantity and price", () => {
    const msg = buildOrderWhatsappMessage(params);
    expect(msg).toContain("Cricket Bat");
    expect(msg).toContain("×1");
    expect(msg).toContain("Cricket Ball");
    expect(msg).toContain("×3");
  });

  it("includes total", () => {
    const msg = buildOrderWhatsappMessage(params);
    expect(msg).toContain("3,400");
  });

  it("includes note when provided", () => {
    const msg = buildOrderWhatsappMessage(params);
    expect(msg).toContain("Size 6 bat please");
  });

  it("omits note section when note is empty", () => {
    const msg = buildOrderWhatsappMessage({ ...params, note: "" });
    expect(msg).not.toContain("Note:");
  });

  it("escapes markdown special chars in product name", () => {
    const msg = buildOrderWhatsappMessage({
      ...params,
      items: [{ product_id: "abc", name: "*Bold* bat", price_inr: 500, qty: 1 }],
    });
    expect(msg).toContain("\\*Bold\\* bat");
  });

  it("produces a valid wa.me link", () => {
    const link = orderWhatsappLink(params);
    expect(link).toMatch(/^https:\/\/wa\.me\//);
    expect(link).toContain(encodeURIComponent("NG-1001").slice(0, 3));
  });
});
