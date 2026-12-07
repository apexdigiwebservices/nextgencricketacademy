import { z } from "zod";
import { consentSchema, phoneSchema } from "@/lib/trial-validation";

export const ENROLL_CONSENT_ERROR = "Please tick the consent box to enroll.";

export const enrollSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(100),
  phone: phoneSchema,
  email: z.string().email().max(255).optional(),
  consent: consentSchema(ENROLL_CONSENT_ERROR),
});

/** Digits for wa.me: Indian 10-digit numbers get the 91 prefix. */
export function whatsappDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}

export function welcomeWhatsappLink(phone: string, name: string, coachName: string): string {
  const text = `Hi ${name}, welcome to NextGen Cricket Academy! This is ${coachName}. Great to have you with us — message me here if you have any questions before your first session.`;
  return `https://wa.me/${whatsappDigits(phone)}?text=${encodeURIComponent(text)}`;
}

export function unseenCount(students: { enrollment_seen: boolean }[]): number {
  return students.filter((s) => !s.enrollment_seen).length;
}
