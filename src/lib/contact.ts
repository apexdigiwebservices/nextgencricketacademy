import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 characters)"),
  phone: z.string().trim().max(20).optional(),
  question: z.string().trim().min(5, "Enter your question (at least 5 characters)").max(500, "Maximum 500 characters"),
});

export function buildContactWhatsAppText(name: string, question: string, phone?: string): string {
  const phoneStr = phone ? ` (My number: ${phone})` : "";
  return `Hi Coach Pravin, I'm ${name}. ${question}${phoneStr}`;
}
