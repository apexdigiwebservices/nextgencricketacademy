import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";

type Opts = { callbackURL: string; errorCallbackURL: string; signUp?: boolean; onDone?: () => void };

const FRIENDLY = "We couldn't sign you in. Please allow pop-ups for this site and try again, or use the email code option.";

// Must be called directly inside a click handler so the browser allows the sign-in popup.
export function startSignIn({ callbackURL, errorCallbackURL, signUp, onDone }: Opts) {
  const fn = signUp ? lovable.auth.signUp : lovable.auth.signIn;
  let p: Promise<{ error?: unknown } | undefined | void>;
  try {
    p = fn.call(lovable.auth, { callbackURL, errorCallbackURL, locale: "en" });
  } catch (e) {
    console.error("Sign-in failed to start", e);
    toast.error(FRIENDLY);
    return;
  }
  void Promise.resolve(p)
    .then((r) => {
      const err = r && typeof r === "object" ? (r as { error?: unknown }).error : undefined;
      if (err) {
        console.error("Sign-in error", err);
        toast.error(FRIENDLY);
      } else onDone?.();
    })
    .catch((e) => {
      console.error("Sign-in error", e);
      toast.error(FRIENDLY);
    });
}
