import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/events")({
  staticData: { sitemap: true },
  head: () => pageHead("Events — NextGen Cricket Academy", "Camps, workshops and match days at NextGen Cricket Academy, Pune. See upcoming events and announcements for players of all ages.", "/events"),
  component: EventsPage,
});

function EventsPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20">
      <p className="text-sm uppercase tracking-[0.25em] text-primary">What's on</p>
      <h1 className="mt-3 text-5xl font-bold">Events</h1>
      <p className="mt-8 text-lg text-muted-foreground">Upcoming events will be listed here once dates and details are confirmed.</p>
      <p className="mt-10 text-muted-foreground">New here? <Link to="/trial" className="text-primary underline">Book a free trial</Link>.</p>
    </section>
  );
}
