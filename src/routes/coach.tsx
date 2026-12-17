import { createFileRoute, Link } from "@tanstack/react-router";
import coach from "@/assets/coach.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";
import { Award, Users, Globe } from "lucide-react";

export const Route = createFileRoute("/coach")({
  staticData: { sitemap: true },
  head: () => pageHead("The Coach — NextGen Cricket Academy", `Meet Coach Pravin Kalyankar, NextGen Cricket Academy Pune. School-level Maharashtra cricketer. Book a free trial session.`, "/coach"),
  component: CoachPage,
});

const credentials = [
  { icon: Award, text: "64th National School Games (Under-17), 2019" },
  { icon: Award, text: "1st runner-up, Maharashtra school state Under-17, 2019" },
  { icon: Award, text: "Under-19 invitation matches for Maharashtra, 2022" },
  { icon: Users, text: "Cricket coach at Educon International School, 2021–2024" },
  { icon: Globe, text: "Coaches in English, Hindi and Marathi" },
];

function CoachPage() {
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2">
        <img src={coach.url} alt={ACADEMY.coachName} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-xl object-cover shadow-lg" />
        <div className="animate-rise">
          <p className="text-sm uppercase tracking-[0.25em] text-primary">Head Coach</p>
          <h1 className="mt-3 text-5xl font-bold leading-tight md:text-6xl">{ACADEMY.coachName}</h1>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">Coach Pravin Kalyankar is the head coach at NextGen Cricket Academy in Pune. A cricketer who represented Maharashtra at school and under-19 level, he now brings that competitive experience to players of every age and skill level.</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">He coaches in English, Hindi and Marathi, and trains players from complete beginners to advanced club cricketers — no batches, one-on-one attention every session.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/trial">Train with the coach — free trial</Link></Button>
            <Button asChild size="lg" variant="outline">
              <a href={whatsappLink("Hi, I'd like to know more about NextGen Cricket Academy.")} target="_blank" rel="noreferrer">WhatsApp the coach</a>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t bg-card">
        <div className="mx-auto max-w-7xl px-5 py-16">
          <p className="text-sm uppercase tracking-[0.25em] text-primary">Playing career &amp; experience</p>
          <h2 className="mt-3 text-3xl font-bold">Played the game at state level.</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {credentials.map((c) => (
              <li key={c.text} className="flex items-start gap-3 rounded-lg border bg-background p-4">
                <c.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-sm leading-snug">{c.text}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <a href={ACADEMY.mapsUrl} target="_blank" rel="noreferrer">Get directions to the academy</a>
            </Button>
            <Button asChild variant="outline">
              <a href={ACADEMY.youtubeUrl} target="_blank" rel="noreferrer">YouTube channel</a>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
