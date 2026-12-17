import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getFeeSettings } from "@/lib/academy.functions";
import { DEFAULT_FEE_INR, DEFAULT_CYCLE_DAYS } from "@/lib/fees";

const DEFAULTS = { feeInr: DEFAULT_FEE_INR, cycleDays: DEFAULT_CYCLE_DAYS };

/**
 * Returns the current monthly fee and billing cycle from academy_settings.
 * Falls back to defaults (₹2000, 30 days) while loading or on error,
 * so SSR and the initial client render always agree — no hydration mismatch.
 */
export function useFeeSettings() {
  const load = useServerFn(getFeeSettings);
  const q = useQuery({
    queryKey: ["fee-settings"],
    queryFn: () => load(),
    staleTime: 60_000,
    placeholderData: DEFAULTS,
  });
  return q.data ?? DEFAULTS;
}
