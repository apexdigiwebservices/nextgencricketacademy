import { createFileRoute, Link } from "@tanstack/react-router";
import coach from "@/assets/coach.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";

export const Route = createFileRoute("/coach")({
  staticData: { sitemap: true },
  head: () => pageHead("The Coach — NextGen Cricket Academy", `Meet Coach Pravin Kalyankar, NextGen Cricket Academy Pune. School-level Maharashtra cricketer. Book a free trial session.`, "/coach"),
  component: CoachPage,
});

function CoachPage() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2">
      <img src={coach.url} alt={ACADEMY.coachName} fetchPriority="high" decoding="async" className="aspect-[4/5] w-full rounded-lg object-cover" />
      <div className="animate-rise">
        <p className="text-sm uppercase tracking-[0.25em] text-primary">Head Coach</p>
        <h1 className="mt-3 text-5xl font-bold">{ACADEMY.coachName}</h1>
        <p className="mt-6 text-lg leading-relaxed">Coach Pravin Kalyankar is the head coach at NextGen Cricket Academy in Pune. A cricketer himself, he played for Maharashtra at school level: he took part in the 64th National School Games (Under-17) in 2019, finished as 1st runner-up at the school state Under-17 level the same year, and played Under-19 invitation matches for Maharashtra in 2022.</p>
        <p className="mt-4 text-lg leading-relaxed">From 2021 to 2024 he worked as the cricket coach at Educon International School. He coaches in English, Hindi and Marathi, and trains players of every age and level at NextGen.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg"><Link to="/trial">Train with the coach — free trial</Link></Button>
          <Button asChild size="lg" variant="outline">
            <a href={whatsappLink("Hi, I'd like to know more about NextGen Cricket Academy.")} target="_blank" rel="noreferrer">WhatsApp the coach</a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href={ACADEMY.mapsUrl} target="_blank" rel="noreferrer">Get directions</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
