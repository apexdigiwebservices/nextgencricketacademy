import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";

export const Route = createFileRoute("/events")({
  staticData: { sitemap: false },
  head: () => pageHead("Events — NextGen Cricket Academy", "Camps, workshops and match days at NextGen Cricket Academy, Pune. Follow us for upcoming event announcements.", "/events"),
  component: EventsPage,
});

function EventsPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20">
      <p className="text-sm uppercase tracking-[0.25em] text-primary">What's on</p>
      <h1 className="mt-3 text-5xl font-bold">Academy Events</h1>
      <p className="mt-8 text-lg text-muted-foreground">
        No events are scheduled right now. Follow us on YouTube or message the coach on WhatsApp to stay updated.
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Button asChild>
          <a href={whatsappLink(`Hi ${ACADEMY.coachName}, I'd like to hear about upcoming events at NextGen Cricket Academy.`)} target="_blank" rel="noreferrer">
            <MessageCircle className="mr-2 h-4 w-4" aria-hidden />
            Message on WhatsApp
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={ACADEMY.youtubeUrl} target="_blank" rel="noreferrer">
            <Youtube className="mr-2 h-4 w-4" aria-hidden />
            YouTube channel
          </a>
        </Button>
      </div>
    </section>
  );
}
