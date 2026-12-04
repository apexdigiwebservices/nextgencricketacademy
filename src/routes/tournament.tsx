import { createFileRoute } from "@tanstack/react-router";
import t from "@/assets/tournament.jpg.asset.json";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/tournament")({
  head: () => pageHead("Tournament — NextGen Cricket Academy", "The NextGen Premier Cup: format, dates and past winners."),
  component: TournamentPage,
});

function TournamentPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <img src={t.url} alt="Players celebrating a wicket" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative mx-auto max-w-7xl px-5 py-28">
          <p className="text-sm uppercase tracking-[0.25em] text-gold">Annual tournament</p>
          <h1 className="mt-3 text-5xl font-bold md:text-6xl">NextGen Premier Cup 2027</h1>
          <p className="mt-4 max-w-xl text-lg opacity-85">Eight teams. Two weekends. Real umpires, coloured kits and a trophy worth chasing.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-20 md:grid-cols-3">
        {[
          ["Format", "T15 league stage, then semi-finals and a floodlit final. Every squad plays at least three games."],
          ["Dates", "League: 6–7 March 2027 · Finals: 13–14 March 2027 at the NextGen Grounds."],
          ["Who can play", "Every enrolled student. Teams are drafted by the coach to keep them balanced across ages."],
        ].map(([h, p]) => (
          <div key={h} className="rounded-lg border bg-card p-7"><h2 className="text-2xl font-semibold">{h}</h2><p className="mt-2 text-muted-foreground">{p}</p></div>
        ))}
      </section>
      <section className="mx-auto max-w-7xl px-5 pb-24">
        <h2 className="text-3xl font-bold">Past champions</h2>
        <ul className="mt-6 divide-y rounded-lg border bg-card">
          {[["2026", "Red Lions", "Aarav Patel — 312 runs"], ["2025", "Gold Hawks", "Ishaan Rao — 14 wickets"], ["2024", "Navy Knights", "Sara Thomas — 268 runs"]].map(([y, team, star]) => (
            <li key={y} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-4 p-5 sm:grid-cols-[4rem_12rem_minmax(0,1fr)]">
              <span className="font-display text-xl text-primary">{y}</span><span className="font-semibold">{team}</span><span className="text-muted-foreground max-sm:col-start-2">{star}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
