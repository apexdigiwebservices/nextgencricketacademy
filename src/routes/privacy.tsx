import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { ACADEMY } from "@/lib/academy-config";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "Privacy Notice — NextGen Cricket Academy",
      "Plain-language privacy notice for NextGen Cricket Academy Pune. What we collect, why, and how to ask for corrections or deletion.",
      "/privacy",
    ),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-16">
      <p className="text-sm uppercase tracking-[0.25em] text-primary">Legal</p>
      <h1 className="mt-3 text-5xl font-bold">Privacy Notice</h1>
      <p className="mt-4 text-sm text-muted-foreground">Last updated: 7 December 2026</p>

      <div className="mt-10 space-y-8 text-muted-foreground">
        <section>
          <h2 className="text-xl font-semibold text-foreground">What we collect</h2>
          <ul className="mt-3 space-y-2">
            <li><strong className="text-foreground">Free trial booking:</strong> your name, phone number, age, preferred date, and an optional message.</li>
            <li><strong className="text-foreground">Enrolment:</strong> your name, phone number, and the email address and display name from your sign-in account. We also store the date you enrolled and the dates your fee was marked as paid.</li>
            <li><strong className="text-foreground">Contact form:</strong> nothing. The form only opens a pre-written WhatsApp message on your own device; we do not receive or store anything from it.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Why we collect it</h2>
          <p className="mt-3">To run the academy — to know who is coming for a trial, to track enrolment and fees, and so the coach can message you.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Who can see it</h2>
          <p className="mt-3">The coach only. No third party receives, purchases, or has access to your information.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Players under 18</h2>
          <p className="mt-3">If a player is under 18, a parent or guardian must agree to the booking or enrolment on their behalf.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Your rights</h2>
          <p className="mt-3">
            To ask for a correction or to have your details removed, message or call the coach:{" "}
            <a href={`tel:+${ACADEMY.whatsappNumber}`} className="underline underline-offset-2 hover:opacity-80">{ACADEMY.phoneDisplay}</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Where it is stored</h2>
          <p className="mt-3">On the site's cloud database (Supabase / PostgreSQL, hosted by Supabase Inc.).</p>
        </section>
      </div>

      <p className="mt-12 rounded-md border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
        This is a plain-language notice, not a legal document.
      </p>
    </section>
  );
}
