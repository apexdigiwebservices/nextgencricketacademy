import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bookTrial } from "@/lib/academy.functions";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";
import { trialSchema } from "@/lib/trial-validation";
import { pageHead } from "@/lib/seo";
import { useFeeSettings } from "@/lib/fee-settings";

export const Route = createFileRoute("/trial")({
  staticData: { sitemap: true },
  head: () => pageHead("Book a Free Trial — NextGen Cricket Academy", "Book a free cricket coaching session at NextGen Cricket Academy in Pune. All ages and levels welcome. Fill in the form and the coach will confirm.", "/trial"),
  component: TrialPage,
});

function TrialPage() {
  const { feeInr } = useFeeSettings();
  const book = useServerFn(bookTrial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation({
    mutationFn: book,
    onError: () => toast.error("Booking failed. Please try again or contact the coach on WhatsApp."),
  });

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = trialSchema.safeParse({ ...raw, message: raw["message"] || undefined });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] = i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    m.mutate({ data: parsed.data });
  };

  if (m.isSuccess) {
    return (
      <section className="mx-auto max-w-xl px-5 py-28 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
        <h1 className="mt-6 text-4xl font-bold">You're booked in!</h1>
        <p className="mt-3 text-muted-foreground">The coach has your details and will expect you on your chosen day. Bring trainers and water.</p>
        <Button asChild size="lg" className="mt-8">
          <a href={whatsappLink("Hi Coach Pravin, I just booked a free trial at NextGen Cricket Academy.")} target="_blank" rel="noreferrer">
            <MessageCircle className="mr-2 h-4 w-4" />Message the coach on WhatsApp
          </a>
        </Button>
      </section>
    );
  }

  const field = (name: string, label: string, el: React.ReactNode) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {el}
      {errors[name] && <p className="text-sm text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2">
      <div>
        <p className="text-sm uppercase tracking-[0.25em] text-primary">First session is on us</p>
        <h1 className="mt-3 text-5xl font-bold leading-tight md:text-6xl">Book a Free Trial</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">Come for one full session with the coach. Any age, any level. If you love it, join for ₹{feeInr.toLocaleString("en-IN")} a month — no batches.</p>
        <ul className="mt-8 space-y-3 text-sm">
          {["No payment needed to book", "Coach confirms within 24 hours", "Bring your own bat or use the academy's", "All ages and skill levels welcome"].map((item) => (
            <li key={item} className="flex items-center gap-2 text-muted-foreground">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={onSubmit} className="space-y-5 rounded-lg border bg-card p-7" noValidate>
        <div hidden aria-hidden="true">
          <Label htmlFor="website">Website</Label>
          <Input id="website" name="website" autoComplete="off" tabIndex={-1} maxLength={500} />
        </div>
        {field("full_name", "Player's name", <Input id="full_name" name="full_name" maxLength={100} />)}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("phone", "Phone (WhatsApp)", <Input id="phone" name="phone" type="tel" maxLength={16} />)}
          {field("age", "Age", <Input id="age" name="age" type="number" min={3} max={80} />)}
        </div>
        {field("preferred_date", "Preferred day", <Input id="preferred_date" name="preferred_date" type="date" />)}
        {field("message", "Anything the coach should know? (optional)", <Textarea id="message" name="message" maxLength={500} />)}
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <input id="consent" name="consent" type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-primary" />
            <Label htmlFor="consent" className="font-normal leading-snug">If the player is under 18, a parent or guardian agrees to this booking and to the academy storing these details. <Link to="/privacy" className="underline underline-offset-2">Privacy notice</Link>.</Label>
          </div>
          {errors["consent"] && <p className="text-sm text-destructive">{errors["consent"]}</p>}
        </div>
        {m.isError && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Booking failed. Please try again or{" "}
            <a href={whatsappLink(`Hi ${ACADEMY.coachName}, I tried to book a free trial but got an error.`)} target="_blank" rel="noreferrer" className="underline underline-offset-2">message the coach on WhatsApp</a>.
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={m.isPending}>{m.isPending ? "Booking…" : "Book my free trial"}</Button>
      </form>
    </section>
  );
}
