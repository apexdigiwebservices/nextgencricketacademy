import { createFileRoute } from "@tanstack/react-router";
import t from "@/assets/tournament.jpg.asset.json";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/tournament")({
  staticData: { sitemap: true },
  head: () => pageHead("Tournament — NextGen Cricket Academy", "Tournament news from NextGen Cricket Academy, Pune. Dates, formats and entry details will be posted here once confirmed.", "/tournament"),
  component: TournamentPage,
});

function TournamentPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <img src={t.url} alt="Players celebrating a wicket" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative mx-auto max-w-7xl px-5 py-28">
          <p className="text-sm uppercase tracking-[0.25em] text-gold">Tournaments</p>
          <h1 className="mt-3 text-5xl font-bold md:text-6xl">NextGen Tournaments</h1>
          <p className="mt-4 max-w-xl text-lg opacity-85">Tournament dates, formats and entry details will be announced once confirmed.</p>
        </div>
      </section>
    </>
  );
}
