import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";

export const Route = createFileRoute("/tournament")({
  staticData: { sitemap: false },
  head: () => pageHead("Tournament — NextGen Cricket Academy", "Tournament news from NextGen Cricket Academy, Pune. Dates, formats and entry details will be posted here once confirmed.", "/tournament"),
  component: TournamentPage,
});

function TournamentPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20">
      <p className="text-sm uppercase tracking-[0.25em] text-primary">Fixtures</p>
      <h1 className="mt-3 text-5xl font-bold">NextGen Tournaments</h1>
      <p className="mt-8 text-lg text-muted-foreground">
        No current fixtures or tournament dates are scheduled. Follow us on YouTube or message the coach on WhatsApp to stay updated when new tournaments are announced.
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Button asChild>
          <a href={whatsappLink(`Hi ${ACADEMY.coachName}, I'd like to hear about upcoming tournaments at NextGen Cricket Academy.`)} target="_blank" rel="noreferrer">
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
