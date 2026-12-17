import { createFileRoute, Link } from "@tanstack/react-router";
import { Target, Brain, Shield, Check } from "lucide-react";
import hero from "@/assets/hero.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { useFeeSettings } from "@/lib/fee-settings";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => pageHead("NextGen Cricket Academy Pune — Coaching for All Ages", "NextGen Cricket Academy in Pune offers cricket coaching for every age. No batches. Book your free trial session today.", "/"),
  component: Index,
});

const pillars = [
  { icon: Shield, title: "Discipline", text: "Discipline is what separates consistent cricketers from occasional ones." },
  { icon: Target, title: "Technique", text: "Sound technique is the foundation every cricketer builds their game on." },
  { icon: Brain, title: "Mindset", text: "A strong mindset helps players perform at their best when it matters." },
];

function Index() {
  const { feeInr, cycleDays } = useFeeSettings();
  const feeFormatted = feeInr.toLocaleString("en-IN");

  const planDetails = [
    `₹${feeFormatted} per month`,
    "All ages welcome",
    "No batches",
    `Fees every ${cycleDays} days`,
  ];

  return (
    <>
      <section className="relative flex min-h-[88vh] items-end overflow-hidden bg-navy text-navy-foreground">
        <img src={hero.url} alt="Batsman playing a cover drive under floodlights" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/60 to-transparent" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 animate-rise">
          <p className="text-sm uppercase tracking-[0.3em] text-gold">NextGen Cricket Academy</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-bold leading-[1.05] md:text-7xl">Develop Your Game</h1>
          <p className="mt-5 max-w-xl text-lg opacity-85">Cricket coaching for every age and experience level. No batches.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/trial">Book a Free Trial</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-navy-foreground/40 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground">
              <Link to="/coach">Meet the Coach</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24">
        <p className="text-sm uppercase tracking-[0.25em] text-primary">The Academy</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold md:text-5xl">The foundations of the game.</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-lg border bg-card p-8 transition hover:-translate-y-1 hover:shadow-lg">
              <p.icon className="h-8 w-8 text-primary" />
              <h3 className="mt-5 text-2xl font-semibold">{p.title}</h3>
              <p className="mt-2 text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-2">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-gold">One simple plan</p>
            <h2 className="mt-3 text-4xl font-bold md:text-5xl">₹{feeFormatted}<span className="text-xl font-normal opacity-70"> / month</span></h2>
            <p className="mt-4 max-w-md opacity-80">No batches. All ages welcome. One coaching plan at ₹{feeFormatted} per month, with fees due every {cycleDays} days.</p>
            <Button asChild size="lg" className="mt-8"><Link to="/trial">Start with a free session</Link></Button>
          </div>
          <ul className="grid gap-3 self-center sm:grid-cols-2">
            {planDetails.map((f) => (
              <li key={f} className="flex items-center gap-3 rounded-md border border-navy-foreground/15 p-4"><Check className="h-4 w-4 shrink-0 text-gold" />{f}</li>
            ))}
          </ul>
        </div>
      </section>

    </>
  );
}
