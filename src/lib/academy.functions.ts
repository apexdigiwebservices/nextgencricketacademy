import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { enrollSchema } from "@/lib/enrollment";
import { trialSchema, isTrialHoneypotFilled, trialBookingError } from "@/lib/trial-validation";
import { DEFAULT_FEE_INR, DEFAULT_CYCLE_DAYS } from "@/lib/fees";

export const bookTrial = createServerFn({ method: "POST" })
  .inputValidator((d) => trialSchema.parse(d))
  .handler(async ({ data }) => {
    if (isTrialHoneypotFilled(data)) return { ok: true };
    const { website: _website, consent: _consent, ...booking } = data;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("trial_bookings").insert({ ...booking, message: booking.message ?? null });
    if (error) throw new Error(trialBookingError(error.message));
    return { ok: true };
  });

// ─── Fee settings ────────────────────────────────────────────────────────────

export const getFeeSettings = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    const { data } = await db
      .from("academy_settings")
      .select("key, value")
      .in("key", ["monthly_fee_inr", "fee_cycle_days"]);
    const rows = (data ?? []) as { key: string; value: unknown }[];
    const feeRow = rows.find((r) => r.key === "monthly_fee_inr")?.value;
    const cycleRow = rows.find((r) => r.key === "fee_cycle_days")?.value;
    return {
      feeInr: typeof feeRow === "number" ? feeRow : DEFAULT_FEE_INR,
      cycleDays: typeof cycleRow === "number" ? cycleRow : DEFAULT_CYCLE_DAYS,
    };
  } catch {
    return { feeInr: DEFAULT_FEE_INR, cycleDays: DEFAULT_CYCLE_DAYS };
  }
});

export const updateFeeSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      feeInr: z.number().int().min(100, "Fee must be at least ₹100").max(100_000, "Fee cannot exceed ₹1,00,000"),
      cycleDays: z.number().int().min(7, "Cycle must be at least 7 days").max(90, "Cycle cannot exceed 90 days"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (isAdmin !== true) throw new Error("Not allowed");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    const { error } = await db
      .from("academy_settings")
      .upsert(
        [
          { key: "monthly_fee_inr", value: data.feeInr, updated_at: now, updated_by: context.userId },
          { key: "fee_cycle_days", value: data.cycleDays, updated_at: now, updated_by: context.userId },
        ],
        { onConflict: "key" },
      );
    if (error) throw new Error("Could not save fee settings. Please try again.");
    return { ok: true };
  });

export const getMyStudent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("students").select("*").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Could not load your profile");
    return data;
  });

export const registerStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => enrollSchema.parse(d))
  .handler(async ({ data, context }) => {
    // The insert trigger sets joined_on = today, last_paid_on = NULL, enrollment_seen = false.
    const { error } = await context.supabase
      .from("students")
      .upsert(
        { user_id: context.userId, full_name: data.full_name, phone: data.phone, email: data.email ?? null },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    if (error) {
      console.error(error);
      throw new Error("Could not enroll you. Please try again.");
    }
    return { ok: true };
  });

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (data !== true) return { isAdmin: false, userId: context.userId, unseen: 0 };
    const { count } = await context.supabase.from("students").select("id", { count: "exact", head: true }).eq("enrollment_seen", false);
    return { isAdmin: true, userId: context.userId, unseen: count ?? 0 };
  });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: ok } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (ok !== true) return { isAdmin: false as const, userId: context.userId, students: [], trials: [] };
    const [s, t] = await Promise.all([
      context.supabase.from("students").select("*").order("created_at", { ascending: false }),
      context.supabase.from("trial_bookings").select("*").order("preferred_date", { ascending: true }),
    ]);
    if (s.error || t.error) throw new Error("Could not load admin data");
    return { isAdmin: true as const, userId: context.userId, students: s.data, trials: t.data };
  });

export const markPaid = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("students").update({ last_paid_on: data.paid_on }).eq("id", data.id);
    if (error) throw new Error("Could not update payment");
    return { ok: true };
  });

export const setTrialStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(["upcoming", "attended", "no_show", "joined"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("trial_bookings").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error("Could not update trial");
    return { ok: true };
  });

export const markEnrollmentSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: ok } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (ok !== true) throw new Error("Not allowed");
    const { error } = await context.supabase.from("students").update({ enrollment_seen: true }).eq("id", data.id);
    if (error) throw new Error("Could not mark as seen");
    return { ok: true };
  });

export const updateStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid(),
      full_name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
      phone: z.string().trim().max(20),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: ok } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (ok !== true) throw new Error("Not allowed");
    const { error } = await context.supabase
      .from("students")
      .update({ full_name: data.full_name, phone: data.phone })
      .eq("id", data.id);
    if (error) throw new Error("Could not update student");
    return { ok: true };
  });
