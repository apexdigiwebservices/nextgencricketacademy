import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const trialSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(100),
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,16}$/, "Enter a valid phone number"),
  age: z.coerce.number().int().min(3, "Age looks too low").max(80, "Age looks too high"),
  preferred_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  message: z.string().trim().max(500).optional(),
});

export const bookTrial = createServerFn({ method: "POST" })
  .inputValidator((d) => trialSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("trial_bookings").insert({ ...data, message: data.message ?? null });
    if (error) {
      console.error(error);
      throw new Error("Could not save your booking. Please try again.");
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
  .inputValidator((d) =>
    z.object({
      full_name: z.string().trim().min(2).max(100),
      phone: z.string().trim().max(16).optional(),
      email: z.string().email().max(255).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("students")
      .upsert(
        { user_id: context.userId, full_name: data.full_name, phone: data.phone ?? null, email: data.email ?? null },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    if (error) {
      console.error(error);
      throw new Error("Could not save your name");
    }
    return { ok: true };
  });

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    return { isAdmin: data === true, userId: context.userId };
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
