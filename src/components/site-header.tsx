import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Phone, MapPin, Youtube, CircleUser, MessageCircle, LayoutDashboard, CalendarCheck, LogOut, Home, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { getIsAdmin } from "@/lib/academy.functions";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { lovable } from "@/integrations/lovable-client";
import { startSignIn } from "@/lib/sign-in";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";
import { Button } from "@/components/ui/button";
import { useFeeSettings } from "@/lib/fee-settings";

const links = [
  { to: "/", label: "Academy" },
  { to: "/coach", label: "Coach" },
  { to: "/shop", label: "Shop" },
  { to: "/contact", label: "Contact" },
  { to: "/turf", label: "Turf" },
  { to: "/events", label: "Events" },
  { to: "/tournament", label: "Tournament" },
] as const;

export function SiteHeader() {
  const { data: session } = lovable.auth.useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [accountOpen, setAccountOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);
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
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to="/trial">Book a Free Trial</Link>
          </Button>
          <button
            type="button"
            aria-label="Account"
            onClick={() => setAccountOpen(true)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-navy-foreground/25 transition hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <CircleUser className="h-5 w-5" />
          </button>
          <button type="button" className="md:hidden h-9 w-9 flex items-center justify-center rounded" aria-label="Menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col border-t border-navy-foreground/10 px-5 py-2 md:hidden" onClick={() => setOpen(false)}>
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="flex min-h-[44px] items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">{l.label}</Link>
          ))}
          <Link to="/trial" className="flex min-h-[44px] items-center text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Book a Free Trial</Link>
        </nav>
      )}
      <AccountSheet open={accountOpen} onOpenChange={setAccountOpen} signedIn={!!session} session={session} onAuthChange={() => void router.invalidate()} />
    </header>
  );
}

type SessionLike = { user?: { name?: string | null; email?: string | null } } | null | undefined;

const itemCls = "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition hover:bg-navy-foreground/10 focus-visible:outline-2 focus-visible:outline-gold";

function AccountSheet({ open, onOpenChange, signedIn, session, onAuthChange }: { open: boolean; onOpenChange: (o: boolean) => void; signedIn: boolean; session: SessionLike; onAuthChange: () => void }) {
  const checkAdmin = useServerFn(getIsAdmin);
  const [isAdmin, setIsAdmin] = useState(false);
  const [unseen, setUnseen] = useState(0);
  useEffect(() => {
    if (!signedIn) { setIsAdmin(false); return; }
    let live = true;
    checkAdmin().then((r) => { if (live) { setIsAdmin(r?.isAdmin === true); setUnseen(r?.unseen ?? 0); } }).catch(() => { if (live) setIsAdmin(false); });
    return () => { live = false; };
  }, [signedIn, checkAdmin, open]);

  const close = () => onOpenChange(false);
  const auth = (signUp: boolean) => {
    startSignIn({ callbackURL: "/my", errorCallbackURL: "/my", signUp, onDone: () => { close(); onAuthChange(); } });
  };
  const signOut = () => {
    void lovable.auth.signOut({ callbackURL: "/" }).then((r) => {
      if (r && typeof r === "object" && "error" in r && r.error) { toast.error("We couldn't sign you out. Please try again."); return; }
      toast.success("Signed out successfully"); close(); onAuthChange();
    }).catch(() => toast.error("We couldn't sign you out. Please try again."));
  };
  const name = session?.user?.name || session?.user?.email || "Student";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex h-full w-[88vw] max-w-sm flex-col overflow-y-auto border-l border-gold/20 bg-navy text-navy-foreground">
        {signedIn ? (
          <SheetHeader className="text-left">
            <SheetTitle className="font-display text-2xl text-navy-foreground truncate">{name}</SheetTitle>
            <SheetDescription className="truncate text-navy-foreground/70">{session?.user?.email ?? "Signed in"}</SheetDescription>
          </SheetHeader>
        ) : (
          <SheetHeader className="text-left">
            <SheetTitle className="font-display text-2xl text-navy-foreground">Welcome to Next<span className="text-gold">Gen</span></SheetTitle>
            <SheetDescription className="text-navy-foreground/70">Sign in to see your practice months, fee due date and pay your fee.</SheetDescription>
          </SheetHeader>
        )}
        <div className="mt-6 flex flex-col gap-1">
          {signedIn ? (
            <>
              <Link to="/my" onClick={close} className={itemCls}><Home className="h-4 w-4 text-gold" />My Page</Link>
              <Link to="/shop" onClick={close} className={itemCls}><ShoppingBag className="h-4 w-4 text-gold" />Shop</Link>
              <Link to="/turf" onClick={close} className={itemCls}><MapPin className="h-4 w-4 text-gold" />Turf Booking</Link>
              <Link to="/trial" onClick={close} className={itemCls}><CalendarCheck className="h-4 w-4 text-gold" />Book a Free Trial</Link>
              <Link to="/contact" onClick={close} className={itemCls}><MessageCircle className="h-4 w-4 text-gold" />Contact</Link>
              {isAdmin && <Link to="/admin" onClick={close} className={itemCls}><LayoutDashboard className="h-4 w-4 text-gold" />Coach dashboard{unseen > 0 && <span aria-label={`${unseen} new enrollments`} className="ml-auto rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold text-white">{unseen}</span>}</Link>}
              <button type="button" onClick={signOut} className={`${itemCls} text-left`}><LogOut className="h-4 w-4 text-gold" />Sign out</button>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <Button onClick={() => auth(false)}>Sign in</Button>
              <Button variant="outline" className="border-navy-foreground/30 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground" onClick={() => auth(true)}>Create account</Button>
            </div>
          )}
        </div>
        <div className="mt-auto border-t border-navy-foreground/15 pt-5">
          <p className="mb-2 px-3 text-xs uppercase tracking-widest text-gold">Contact the academy</p>
          <a href={`tel:+${ACADEMY.whatsappNumber}`} onClick={close} className={itemCls}><Phone className="h-4 w-4" />{ACADEMY.phoneDisplay}</a>
          <a href={whatsappLink("Hi, I have a question about NextGen Cricket Academy.")} target="_blank" rel="noreferrer" onClick={close} className={itemCls}><MessageCircle className="h-4 w-4" />WhatsApp</a>
          <a href={ACADEMY.mapsUrl} target="_blank" rel="noreferrer" onClick={close} className={itemCls}><MapPin className="h-4 w-4" />Get directions</a>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function SiteFooter() {
  const { feeInr } = useFeeSettings();
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 md:grid-cols-3">
        <div>
          <Link to="/" className="font-display text-2xl hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Next<span className="text-gold">Gen</span> Cricket Academy</Link>
          <p className="mt-3 max-w-xs text-sm opacity-70">One programme for every age. ₹{feeInr.toLocaleString("en-IN")} a month. No batches — come when you train best.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm opacity-80">
          {links.map((l) => <Link key={l.to} to={l.to} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">{l.label}</Link>)}
          <Link to="/trial" className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Free Trial</Link>
          <Link to="/shop" className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Shop</Link>
        </div>
        <div className="text-sm opacity-70">
          <p>© {new Date().getFullYear()} NextGen Cricket Academy</p>
          <ul className="mt-3 flex flex-col gap-2">
            <li><a href={`tel:+${ACADEMY.whatsappNumber}`} className="inline-flex items-center gap-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"><Phone className="h-4 w-4" />{ACADEMY.phoneDisplay}</a></li>
            <li><a href={ACADEMY.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"><MapPin className="h-4 w-4" />Get directions</a></li>
            <li><a href={ACADEMY.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"><Youtube className="h-4 w-4" />YouTube channel</a></li>
          </ul>
          <Link to="/admin" className="mt-4 inline-block underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Coach login</Link>
          <Link to="/privacy" className="mt-2 inline-block underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Privacy notice</Link>
        </div>
      </div>
    </footer>
  );
}
