import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, Phone, MapPin, Youtube } from "lucide-react";
import { lovable } from "@/integrations/lovable-client";
import { startSignIn } from "@/lib/sign-in";
import { ACADEMY } from "@/lib/academy-config";
import { Button } from "@/components/ui/button";

const links = [
  { to: "/", label: "Academy" },
  { to: "/coach", label: "Coach" },
  { to: "/events", label: "Events" },
  { to: "/tournament", label: "Tournament" },
] as const;

export function SiteHeader() {
  const { data: session } = lovable.auth.useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const signIn = () => {
    startSignIn({ callbackURL: "/my", errorCallbackURL: "/my", onDone: () => void router.invalidate() });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-navy-foreground/10 bg-navy/95 text-navy-foreground backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link to="/" className="font-display text-xl tracking-wide">
          Next<span className="text-gold">Gen</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm md:flex">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="opacity-80 transition hover:opacity-100" activeProps={{ className: "text-gold opacity-100" }} activeOptions={{ exact: true }}>
              {l.label}
            </Link>
          ))}
          {session ? (
            <Link to="/my" className="opacity-80 hover:opacity-100" activeProps={{ className: "text-gold opacity-100" }}>My Page</Link>
          ) : (
            <button onClick={signIn} className="opacity-80 hover:opacity-100">Student login</button>
          )}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to="/trial">Book a Free Trial</Link>
          </Button>
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-4 border-t border-navy-foreground/10 px-5 py-5 md:hidden" onClick={() => setOpen(false)}>
          {links.map((l) => (
            <Link key={l.to} to={l.to}>{l.label}</Link>
          ))}
          {session ? <Link to="/my">My Page</Link> : <button className="text-left" onClick={signIn}>Student login</button>}
          <Link to="/trial" className="text-gold">Book a Free Trial</Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl">Next<span className="text-gold">Gen</span> Cricket Academy</p>
          <p className="mt-3 max-w-xs text-sm opacity-70">One programme for every age. ₹2000 a month. No batches — come when you train best.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm opacity-80">
          {links.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
          <Link to="/trial">Free Trial</Link>
        </div>
        <div className="text-sm opacity-70">
          <p>© {new Date().getFullYear()} NextGen Cricket Academy</p>
          <ul className="mt-3 flex flex-col gap-2">
            <li><a href={`tel:+${ACADEMY.whatsappNumber}`} className="inline-flex items-center gap-2 hover:underline"><Phone className="h-4 w-4" />{ACADEMY.phoneDisplay}</a></li>
            <li><a href={ACADEMY.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:underline"><MapPin className="h-4 w-4" />Get directions</a></li>
            <li><a href={ACADEMY.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:underline"><Youtube className="h-4 w-4" />YouTube channel</a></li>
          </ul>
          <Link to="/admin" className="mt-4 inline-block underline-offset-4 hover:underline">Coach login</Link>
        </div>
      </div>
    </footer>
  );
}
