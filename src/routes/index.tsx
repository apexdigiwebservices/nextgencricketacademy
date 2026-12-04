import { createFileRoute, Link } from "@tanstack/react-router";
import { Target, Brain, Shield, Check } from "lucide-react";
import hero from "@/assets/hero.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { MONTHLY_FEE_INR } from "@/lib/fees";

export const Route = createFileRoute("/")({
  head: () => pageHead("NextGen Cricket Academy — Where Champions Are Made", "Elite cricket coaching for every age. One plan, ₹2000 a month, no batches. Book your free trial today."),
  component: Index,
});

const pillars = [
  { icon: Shield, title: "Discipline", text: "Every session starts on time and ends with intent. Habits build cricketers." },
  { icon: Target, title: "Technique", text: "Grip, stance, release — refined ball by ball with video feedback." },
  { icon: Brain, title: "Mindset", text: "Pressure drills and match simulation so nerves turn into focus." },
];

const facilities = ["Turf & matting pitches", "Floodlit nets", "Bowling machines", "Video analysis", "Fitness zone", "Pavilion & changing rooms"];

function Index() {
  return (
    <>
      <section className="relative flex min-h-[88vh] items-end overflow-hidden bg-navy text-navy-foreground">
        <img src={hero.url} alt="Batsman playing a cover drive under floodlights" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/60 to-transparent" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 animate-rise">
          <p className="text-sm uppercase tracking-[0.3em] text-gold">NextGen Cricket Academy</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-bold leading-[1.05] md:text-7xl">Where Champions Are Made</h1>
          <p className="mt-5 max-w-xl text-lg opacity-85">Elite coaching for every age — from first grip to state trials. No batches. Train when you're ready.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/trial">Book a Free Trial</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-navy-foreground/40 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground">
              <Link to="/coach">Meet the Coach</Link>
            </Button>
          </div>
          <dl className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-navy-foreground/15 pt-6">
            {[["500+", "Students trained"], ["15+", "Years coaching"], ["40+", "State-level players"]].map(([n, l]) => (
              <div key={l}><dt className="font-display text-3xl text-gold md:text-4xl">{n}</dt><dd className="text-xs opacity-70 md:text-sm">{l}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24">
        <p className="text-sm uppercase tracking-[0.25em] text-primary">The Academy</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold md:text-5xl">Built on the old values of the game, coached with today's science.</h2>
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
            <h2 className="mt-3 text-4xl font-bold md:text-5xl">₹{MONTHLY_FEE_INR.toLocaleString("en-IN")}<span className="text-xl font-normal opacity-70"> / month</span></h2>
            <p className="mt-4 max-w-md opacity-80">No batches, no age groups to wait for. Every player — six or sixty — gets the same coaching, nets and facilities. Fees renew every 30 days.</p>
            <Button asChild size="lg" className="mt-8"><Link to="/trial">Start with a free session</Link></Button>
          </div>
          <ul className="grid gap-3 self-center sm:grid-cols-2">
            {facilities.map((f) => (
              <li key={f} className="flex items-center gap-3 rounded-md border border-navy-foreground/15 p-4"><Check className="h-4 w-4 shrink-0 text-gold" />{f}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24">
        <h2 className="text-4xl font-bold">What parents say</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            ["My son went from backyard cricket to his school's opening batsman in eight months.", "Priya S., parent"],
            ["No fixed batch means I train after work. Best decision I made at 34.", "Arjun M., player"],
            ["The video sessions fixed my action. I'm bowling 10 km/h quicker.", "Rohan K., U-16 pacer"],
          ].map(([q, a]) => (
            <figure key={a} className="rounded-lg border-l-4 border-gold bg-card p-7">
              <blockquote className="font-display text-lg leading-relaxed">“{q}”</blockquote>
              <figcaption className="mt-4 text-sm text-muted-foreground">{a}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
