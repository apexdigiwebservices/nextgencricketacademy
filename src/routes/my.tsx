import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { MessageCircle } from "lucide-react";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getMyStudent, registerStudent } from "@/lib/academy.functions";
import { enrollSchema } from "@/lib/enrollment";
import { ACADEMY, upiLink, whatsappLink } from "@/lib/academy-config";
import { MONTHLY_FEE_INR, daysUntilDue, monthsPracticing, nextDueDate, todayIso } from "@/lib/fees";
import { pageHead } from "@/lib/seo";
import { startSignIn } from "@/lib/sign-in";

export const Route = createFileRoute("/my")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>) => ({
    ...(typeof s["error"] === "string" ? { error: s["error"] } : {}),
    ...(typeof s["error_description"] === "string" ? { error_description: s["error_description"] } : {}),
  }),
  head: () => {
    const head = pageHead("My Page — NextGen Cricket Academy", "Check your months of practice, next fee due date and pay your NextGen Cricket Academy fee by UPI.");
    return { meta: [...head.meta, { name: "robots", content: "noindex, nofollow" }] };
  },
  component: MyPage,
});

const fmt = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function MyPage() {
  const { data: session } = lovable.auth.useSession();
  const search = Route.useSearch();
  const router = useRouter();
  const signIn = () => {
    startSignIn({ callbackURL: "/my", errorCallbackURL: "/my", onDone: () => void router.invalidate() });
  };
  const signUp = () => {
    startSignIn({ callbackURL: "/my", errorCallbackURL: "/my", signUp: true, onDone: () => void router.invalidate() });
  };

  if (!session) {
    return (
      <section className="mx-auto max-w-md px-5 py-28 text-center">
        <h1 className="text-4xl font-bold">Student login</h1>
        {search.error && (
          <p className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">Sign-in didn't complete.{search.error_description ? ` ${search.error_description}` : ""}</p>
        )}
        <p className="mt-3 text-muted-foreground">Log in to see your months of practice, your next fee date and pay the coach.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={signIn} size="lg">Log in</Button>
          <Button onClick={signUp} size="lg" variant="outline">Create account</Button>
        </div>
      </section>
    );
  }
  return <StudentArea email={session.user.email ?? undefined} name={session.user.name ?? ""} />;
}

function StudentArea({ email, name }: { email: string | undefined; name: string }) {
  const fetchMe = useServerFn(getMyStudent);
  const register = useServerFn(registerStudent);
  const qc = useQueryClient();
  const router = useRouter();
  const me = useQuery({ queryKey: ["me"], queryFn: () => fetchMe() });
  const [fullName, setFullName] = useState(name);
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [justEnrolled, setJustEnrolled] = useState(false);
  const reg = useMutation({ mutationFn: register, onSuccess: () => { setJustEnrolled(true); void qc.invalidateQueries({ queryKey: ["me"] }); } });
  const enroll = () => {
    const parsed = enrollSchema.safeParse({ full_name: fullName, phone, consent, ...(email ? { email } : {}) });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] = i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    reg.mutate({ data: parsed.data });
  };

  const accountBar = (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" onClick={() => { void lovable.auth.openAccount({ locale: "en" }); }}>Manage account</Button>
      <Button variant="ghost" size="sm" onClick={() => { void lovable.auth.signOut({ callbackURL: "/" }).then(() => router.invalidate()); }}>Sign out</Button>
    </div>
  );

  if (me.isPending) return <p className="px-5 py-28 text-center text-muted-foreground">Loading your page…</p>;
  if (me.isError) return <p className="px-5 py-28 text-center text-destructive">Couldn't load your page. Please refresh.</p>;

  if (!me.data) {
    const err = (k: string) => errors[k] && <p className="text-sm text-destructive">{errors[k]}</p>;
    return (
      <section className="mx-auto max-w-md px-5 py-24">
        <h1 className="text-4xl font-bold">Enroll in the academy</h1>
        <p className="mt-3 text-muted-foreground">Signing in doesn't enroll you. Enrolling starts your training at ₹{MONTHLY_FEE_INR.toLocaleString("en-IN")} every 30 days — no batches, all ages. Your practice counter and first fee date start the day you enroll.</p>
        <form className="mt-8 space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); enroll(); }}>
          <div className="space-y-2"><Label htmlFor="fn">Full name</Label><Input id="fn" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} />{err("full_name")}</div>
          <div className="space-y-2"><Label htmlFor="ph">Phone (WhatsApp)</Label><Input id="ph" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={16} />{err("phone")}</div>
          <div className="space-y-2">
            <div className="flex items-start gap-3">
              <input id="enroll-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-primary" />
              <Label htmlFor="enroll-consent" className="font-normal leading-snug">If the student is under 18, a parent or guardian agrees to enroll them and to the academy storing these details. <Link to="/privacy" className="underline underline-offset-2">Privacy notice</Link>.</Label>
            </div>
            {err("consent")}
          </div>
          {reg.isError && <p className="text-sm text-destructive">{reg.error.message}</p>}
          <Button type="submit" className="w-full" disabled={reg.isPending}>{reg.isPending ? "Enrolling…" : "Enroll now"}</Button>
        </form>
        <div className="mt-8">{accountBar}</div>
      </section>
    );
  }

  const s = me.data;
  const today = todayIso();
  const months = monthsPracticing(s.joined_on, today);
  const due = nextDueDate(s.joined_on, s.last_paid_on);
  const left = daysUntilDue(s.joined_on, s.last_paid_on, today);
  const dueText = left > 0 ? `${left} day${left === 1 ? "" : "s"} left` : left === 0 ? "Due today" : `${-left} day${left === -1 ? "" : "s"} overdue`;
  const waText = `Hi ${ACADEMY.coachName}, this is ${s.full_name}. I've paid my NextGen fee of ₹${MONTHLY_FEE_INR} (due ${fmt(due)}). Attaching the payment screenshot.`;

  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm uppercase tracking-[0.25em] text-primary">My Page</p>
          <h1 className="mt-2 truncate text-4xl font-bold md:text-5xl">Hi, {s.full_name}</h1>
        </div>
        {accountBar}
      </div>

      {justEnrolled && (
        <p role="status" className="mt-6 rounded-md border border-primary/30 bg-primary/10 p-4 font-medium">You're enrolled. {ACADEMY.coachName} has been notified.</p>
      )}

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <div className="rounded-lg bg-navy p-7 text-navy-foreground">
          <p className="text-sm opacity-70">Practising for</p>
          <p className="mt-2 font-display text-5xl text-gold">{months}</p>
          <p className="opacity-80">month{months === 1 ? "" : "s"} · since {fmt(s.joined_on)}</p>
        </div>
        <div className={`rounded-lg border p-7 ${left < 0 ? "border-destructive bg-destructive/5" : "bg-card"}`}>
          <p className="text-sm text-muted-foreground">Next fee due</p>
          <p className="mt-2 font-display text-3xl">{fmt(due)}</p>
          <p className={left < 0 ? "font-medium text-destructive" : "text-muted-foreground"}>{dueText}</p>
        </div>
        <div className="rounded-lg border bg-card p-7">
          <p className="text-sm text-muted-foreground">Last payment</p>
          <p className="mt-2 font-display text-3xl">{s.last_paid_on ? fmt(s.last_paid_on) : "—"}</p>
          <p className="text-muted-foreground">₹{MONTHLY_FEE_INR.toLocaleString("en-IN")} every 30 days</p>
        </div>
      </div>

      <div className="mt-10 grid gap-8 rounded-lg border bg-card p-7 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="mx-auto rounded-md bg-background p-4">
          <QRCodeSVG value={upiLink(MONTHLY_FEE_INR, `NextGen fee ${s.full_name}`)} size={200} />
        </div>
        <div className="min-w-0">
          <h2 className="text-3xl font-bold">Pay your fee</h2>
          <ol className="mt-4 space-y-2 text-muted-foreground">
            <li>1. Scan the QR with any UPI app (GPay, PhonePe, Paytm) and pay ₹{MONTHLY_FEE_INR}.</li>
            <li>2. Take a screenshot of the successful payment.</li>
            <li>3. Tap below to open WhatsApp and send the screenshot to the coach.</li>
          </ol>
          <p className="mt-3 text-sm">UPI ID: <span className="font-medium">{ACADEMY.upiId}</span></p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg"><a href={whatsappLink(waText)} target="_blank" rel="noreferrer"><MessageCircle /> Send screenshot on WhatsApp</a></Button>
            <Button asChild size="lg" variant="outline" className="md:hidden"><a href={upiLink(MONTHLY_FEE_INR, `NextGen fee ${s.full_name}`)}>Open UPI app</a></Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">The coach marks your fee as paid once he sees the screenshot; your due date then moves 30 days ahead.</p>
        </div>
      </div>
    </section>
  );
}
