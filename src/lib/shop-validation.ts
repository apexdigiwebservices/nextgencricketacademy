import { z } from "zod";
import { phoneSchema, consentSchema } from "@/lib/trial-validation";
import { whatsappLink, ACADEMY } from "@/lib/academy-config";

export const MAX_QTY_PER_LINE = 20;
export const MAX_LINES_PER_ORDER = 10;
export const ORDER_RATE_LIMIT_COUNT = 3;
export const ORDER_RATE_LIMIT_HOURS = 24;
export const ORDER_DUPLICATE_MINUTES = 5;

export const ORDER_CONSENT_ERROR = "Please tick the box to place your order.";

export const cartItemSchema = z.object({
  product_id: z.string().uuid(),
  qty: z.coerce.number().int().min(1).max(MAX_QTY_PER_LINE),
});

export const placeOrderSchema = z.object({
  customer_name: z.string().trim().min(2, "Enter your name").max(200),
  phone: phoneSchema,
  note: z.string().trim().max(500).optional().default(""),
  items: z.array(cartItemSchema).min(1, "Your cart is empty").max(MAX_LINES_PER_ORDER, `Max ${MAX_LINES_PER_ORDER} different items per order`),
  consent: consentSchema(ORDER_CONSENT_ERROR),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export interface OrderLineSnapshot {
  product_id: string;
  name: string;
  price_inr: number;
  qty: number;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export function buildOrderWhatsappMessage(params: {
  orderNo: string;
  customerName: string;
  phone: string;
  items: OrderLineSnapshot[];
  total: number;
  note: string;
}): string {
  const { orderNo, customerName, phone, items, total, note } = params;
  const lines = items.map((i) => `  • ${escapeWa(i.name)} ×${i.qty} — ${formatInr(i.price_inr * i.qty)}`);
  const parts = [
    `*New shop order ${escapeWa(orderNo)}*`,
    `Customer: ${escapeWa(customerName)}`,
    `Phone: ${escapeWa(phone)}`,
    ``,
    `Items:`,
    ...lines,
    ``,
    `*Total: ${formatInr(total)}*`,
  ];
  if (note.trim()) parts.push(``, `Note: ${escapeWa(note.trim())}`);
  parts.push(``, `Payment: UPI or cash when order is confirmed.`);
  return parts.join("\n");
}

function escapeWa(text: string): string {
  return text.replace(/[*_~`]/g, "\\$&");
}

export function orderWhatsappLink(params: Parameters<typeof buildOrderWhatsappMessage>[0]): string {
  return whatsappLink(buildOrderWhatsappMessage(params));
}

export function customerWhatsappLink(phone: string, orderNo: string): string {
  const d = phone.replace(/\D/g, "");
  const digits = d.length === 10 ? `91${d}` : d;
  const text = `Hi, regarding your order ${orderNo} from NextGen Cricket Academy — your order is confirmed! Please pay ${ACADEMY.coachName} by UPI or cash when you collect.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function orderErrorMessage(msg: string): string {
  if (msg.includes("ORDER_RATE_LIMIT")) return `You've placed too many orders recently. Please try again in ${ORDER_RATE_LIMIT_HOURS} hours.`;
  if (msg.includes("ORDER_DUPLICATE")) return "An identical order was placed a few minutes ago. Please wait a moment before placing another.";
  if (msg.includes("OUT_OF_STOCK")) return "One or more items in your cart are out of stock. Please update your cart.";
  if (msg.includes("INACTIVE_PRODUCT")) return "One or more products are no longer available. Please update your cart.";
  return "Could not place your order. Please try again.";
}
