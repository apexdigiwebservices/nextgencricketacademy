import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Mail, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";

export const Route = createFileRoute("/turf")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "Turf Booking — NextGen Cricket Academy",
      "Book the NextGen Cricket Academy turf in Pune for private practice, matches or group sessions. Contact the coach on WhatsApp or email to check availability.",
      "/turf",
    ),
  component: TurfPage,
});

const WHATSAPP_MSG =
  "Hi Coach Pravin, I'd like to book the turf at NextGen Cricket Academy. Please let me know the availability and pricing.";

function TurfPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20">
      <div className="grid gap-10 md:grid-cols-2 md:items-start">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-primary">Hire the ground</p>
          <h1 className="mt-3 text-5xl font-bold">Book the Turf</h1>
          <p className="mt-5 text-lg text-muted-foreground">
            Available for private practice, matches and group sessions. Contact the coach to check availability and pricing.
          </p>
        </div>
        <img
          src="/images/nets-facility-224.webp"
          alt="NextGen Cricket Academy practice nets in Pune"
          loading="lazy"
          decoding="async"
          width={224}
          height={484}
          className="mx-auto w-full max-w-xs rounded-xl object-cover shadow-md md:max-w-sm"
        />
      </div>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2">
        {[
          "Access to the full cricket ground",
          "Practice nets available",
          "Suitable for all ages and formats",
          "Flexible time slots — subject to academy schedule",
        ].map((item) => (
          <li key={item} className="flex items-start gap-3 rounded-lg border bg-card p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <span className="text-sm">{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-12">
        <h2 className="text-2xl font-bold">How to book</h2>
        <p className="mt-2 text-muted-foreground">
          Reach the coach directly on WhatsApp or email. No advance payment required to enquire.
        </p>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <a href={whatsappLink(WHATSAPP_MSG)} target="_blank" rel="noreferrer">
              <MessageCircle className="mr-2 h-4 w-4" aria-hidden />
              WhatsApp the coach
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
            <a
              href={`mailto:${ACADEMY.coachEmail}?subject=${encodeURIComponent("Turf booking enquiry — NextGen Cricket Academy")}&body=${encodeURIComponent(WHATSAPP_MSG)}`}
            >
              <Mail className="mr-2 h-4 w-4" aria-hidden />
              Email the coach
            </a>
          </Button>
        </div>
      </div>

      <p className="mt-12 rounded-lg border bg-muted/30 px-5 py-4 text-sm text-muted-foreground">
        Bookings are subject to availability. The coach will confirm your slot on WhatsApp or by email within 24 hours.
        No advance payment is required to enquire.
      </p>
    </section>
  );
}
