import { createFileRoute, Link } from "@tanstack/react-router";
import coach from "@/assets/coach.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { ACADEMY } from "@/lib/academy-config";

export const Route = createFileRoute("/coach")({
  head: () => pageHead("The Coach — NextGen Cricket Academy", `Meet ${ACADEMY.coachName}, head coach at NextGen Cricket Academy.`),
  component: CoachPage,
});

function CoachPage() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2">
      <img src={coach.url} alt={ACADEMY.coachName} className="aspect-[4/5] w-full rounded-lg object-cover" />
      <div className="animate-rise">
        <p className="text-sm uppercase tracking-[0.25em] text-primary">Head Coach</p>
        <h1 className="mt-3 text-5xl font-bold">{ACADEMY.coachName}</h1>
        <p className="mt-2 text-muted-foreground">BCCI Level 2 certified · 15+ years coaching · Former Ranji Trophy all-rounder</p>
        <p className="mt-6 text-lg leading-relaxed">Vikram has spent fifteen years turning raw talent into match-ready cricketers. His sessions blend classic technique with video analysis and fitness work, and he coaches every player personally — no assistants running your nets.</p>
        <ul className="mt-6 space-y-2">
          <li>• Batting technique & shot selection</li>
          <li>• Pace and spin bowling actions</li>
          <li>• Fielding, fitness and match temperament</li>
        </ul>
        <Button asChild size="lg" className="mt-8"><Link to="/trial">Train with the coach — free trial</Link></Button>
      </div>
    </section>
  );
}
