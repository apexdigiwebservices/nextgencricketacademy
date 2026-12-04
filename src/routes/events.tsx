import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/events")({
  head: () => pageHead("Events — NextGen Cricket Academy", "Camps, workshops and match days at NextGen Cricket Academy."),
  component: EventsPage,
});

const events = [
  { date: "20 Dec 2026", title: "Winter Batting Camp", text: "Five mornings of focused batting work: footwork, playing spin and the short ball." },
  { date: "10 Jan 2027", title: "Fast Bowling Clinic", text: "Run-up, load and release with speed-gun readings and video breakdowns." },
  { date: "26 Jan 2027", title: "Republic Day Family Match", text: "Students, parents and coaches mix teams for a fun 20-over game." },
  { date: "14 Feb 2027", title: "Fitness & Fielding Day", text: "Agility tests, catching drills and a nutrition talk for players and parents." },
];

function EventsPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20">
      <p className="text-sm uppercase tracking-[0.25em] text-primary">What's on</p>
      <h1 className="mt-3 text-5xl font-bold">Events</h1>
      <div className="mt-12 space-y-5">
        {events.map((e) => (
          <article key={e.title} className="grid gap-4 rounded-lg border bg-card p-6 transition hover:shadow-md sm:grid-cols-[10rem_minmax(0,1fr)]">
            <p className="flex items-center gap-2 font-medium text-primary"><CalendarDays className="h-4 w-4" />{e.date}</p>
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold">{e.title}</h2>
              <p className="mt-1 text-muted-foreground">{e.text}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-10 text-muted-foreground">All events are free for enrolled students. New here? <Link to="/trial" className="text-primary underline">Book a free trial</Link>.</p>
    </section>
  );
}
