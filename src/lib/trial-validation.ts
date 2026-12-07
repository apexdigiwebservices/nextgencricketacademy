import { z } from "zod";

export const phoneSchema = z.string().trim().regex(/^[0-9+\-\s]{8,16}$/, "Enter a valid phone number")
  .transform((phone) => phone.replace(/\D/g, ""))
  .pipe(z.string().min(8, "Enter a valid phone number").max(16));

/** A required consent checkbox: accepts true or the browser's "on" form value. */
export const consentSchema = (message: string) =>
  z.preprocess((v) => v === true || v === "on" || v === "true", z.literal(true, { error: message }));

export const TRIAL_CONSENT_ERROR = "Please tick the consent box to book the trial.";

export const trialSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(100),
  phone: phoneSchema,
  age: z.coerce.number().int().min(3, "Age looks too low").max(80, "Age looks too high"),
  preferred_date: z.iso.date({ error: "Pick a valid date" }),
  message: z.string().trim().max(500).optional(),
  consent: consentSchema(TRIAL_CONSENT_ERROR),
  website: z.string().max(500).optional(),
});

export function isTrialHoneypotFilled(data: { website?: string | undefined }): boolean {
  return Boolean(data.website?.trim());
}

export function trialBookingError(message: string): string {
  if (message.includes("TRIAL_DUPLICATE")) {
    return "You already have a trial booked for this phone number on that day. Please choose another day.";
  }
  if (message.includes("TRIAL_RATE_LIMIT")) {
    return "You've reached the limit of 3 bookings in 24 hours for this phone number. Please try again later.";
  }
  return "Could not save your booking. Please try again.";
}
