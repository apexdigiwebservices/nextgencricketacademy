import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { enrollSchema } from "@/lib/enrollment";
import { trialSchema, isTrialHoneypotFilled, trialBookingError } from "@/lib/trial-validation";

export const bookTrial = createServerFn({ method: "POST" })
  .inputValidator((d) => trialSchema.parse(d))
  .handler(async ({ data }) => {
    if (isTrialHoneypotFilled(data)) return { ok: true };
    const { website: _website, consent: _consent, ...booking } = data;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // The insert trigger serializes checks per phone across server instances.
    const { error } = await supabaseAdmin.from("trial_bookings").insert({ ...booking, message: booking.message ?? null });
    if (error) {
      console.error("[bookTrial] insert error:", error.code, error.message);
      throw new Error(trialBookingError(error.message));
    }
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
