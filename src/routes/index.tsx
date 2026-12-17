import { createFileRoute, Link } from "@tanstack/react-router";
import { Target, Brain, Shield, Check, ArrowRight } from "lucide-react";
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

const stats = [
  { value: "All ages", label: "welcome" },
  { value: "1-on-1", label: "coaching style" },
  { value: "Pune", label: "based academy" },
  { value: "Free", label: "first session" },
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

      <div className="border-b bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="px-6 py-5 text-center md:py-6">
              <p className="font-display text-2xl font-bold text-primary md:text-3xl">{s.value}</p>
              <p className="mt-0.5 text-xs uppercase tracking-widest text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-5 py-24">
        <p className="text-sm uppercase tracking-[0.25em] text-primary">The Academy</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold md:text-5xl">The foundations of the game.</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-lg border bg-card p-8 transition hover:-translate-y-1 hover:shadow-md">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <p.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="mt-5 text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Button asChild variant="outline" size="lg">
            <Link to="/coach">Meet the coach <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      <section className="overflow-hidden border-t border-b bg-muted/40">
        <div className="mx-auto grid max-w-7xl items-center gap-0 md:grid-cols-2">
          <img
            src="/images/bowling-action-400.webp"
            alt="Player bowling in the nets at NextGen Cricket Academy, Pune"
            loading="lazy"
            decoding="async"
            width={400}
            height={866}
            className="h-80 w-full object-cover object-top md:h-full md:max-h-[520px]"
          />
          <div className="px-8 py-12 md:px-12">
            <p className="text-sm uppercase tracking-[0.25em] text-primary">Training at NextGen</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">The nets. The coach. The reps.</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">Every session at NextGen is one-on-one with Coach Pravin. No batches, no waiting — just focused work on your game at a time that suits you.</p>
            <Button asChild size="lg" className="mt-8"><Link to="/trial">Book a free trial session</Link></Button>
          </div>
        </div>
      </section>

      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-2">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-gold">One simple plan</p>
            <h2 className="mt-3 font-display text-5xl font-bold md:text-6xl">₹{feeFormatted}<span className="text-2xl font-normal opacity-60"> /mo</span></h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed opacity-80">No batches. No fixed schedules. Train with the coach at ₹{feeFormatted} per month — fees due every {cycleDays} days.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/trial">Start with a free session</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-navy-foreground/40 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground">
                <Link to="/contact">Ask a question</Link>
              </Button>
            </div>
          </div>
          <ul className="grid gap-3 self-center sm:grid-cols-2">
            {planDetails.map((f) => (
              <li key={f} className="flex items-center gap-3 rounded-md border border-navy-foreground/15 bg-navy-foreground/5 p-4 text-sm"><Check className="h-4 w-4 shrink-0 text-gold" />{f}</li>
            ))}
          </ul>
        </div>
      </section>

    </>
  );
}
