import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAdminData, markPaid, setTrialStatus } from "@/lib/academy.functions";
import { pageHead } from "@/lib/seo";
import { daysUntilDue, monthsPracticing, nextDueDate, todayIso } from "@/lib/fees";

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: false },
  head: () => {
    const head = pageHead("Coach Admin — NextGen Cricket Academy", "Private student and free-trial management for the NextGen coach.");
    return { meta: [...head.meta, { name: "robots", content: "noindex, nofollow" }] };
  },
  component: AdminPage,
});

const fmt = (iso: string) => new Date(iso.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function AdminPage() {
  const { data: session } = lovable.auth.useSession();
  const router = useRouter();
  if (!session) {
    return (
      <section className="mx-auto max-w-md px-5 py-28 text-center">
        <h1 className="text-4xl font-bold">Coach login</h1>
        <p className="mt-3 text-muted-foreground">This area is private to the academy.</p>
        <Button className="mt-8" size="lg" onClick={() => { void lovable.auth.signIn({ callbackURL: "/admin", errorCallbackURL: "/my", locale: "en" }).then((r) => { if (!r?.error) void router.invalidate(); }); }}>Log in</Button>
      </section>
    );
  }
  return <AdminArea />;
}

function AdminArea() {
  const load = useServerFn(getAdminData);
  const pay = useServerFn(markPaid);
  const status = useServerFn(setTrialStatus);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin"], queryFn: () => load() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const payM = useMutation({ mutationFn: pay, onSuccess: () => { toast.success("Marked as paid"); void refresh(); }, onError: (e) => toast.error(e.message) });
  const stM = useMutation({ mutationFn: status, onSuccess: refresh, onError: (e) => toast.error(e.message) });

  if (q.isPending) return <p className="px-5 py-28 text-center text-muted-foreground">Loading…</p>;
  if (q.isError) return <p className="px-5 py-28 text-center text-destructive">Couldn't load admin data.</p>;
  if (!q.data.isAdmin) {
    return (
      <section className="mx-auto max-w-lg px-5 py-28 text-center">
        <h1 className="text-3xl font-bold">No coach access</h1>
        <p className="mt-3 text-muted-foreground">This account isn't a coach account yet. Your account ID:</p>
        <code className="mt-2 inline-block break-all rounded bg-muted px-2 py-1 text-xs">{q.data.userId}</code>
      </section>
    );
  }

  const today = todayIso();
  const upcoming = q.data.trials.filter((t) => t.status === "upcoming");

  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="text-4xl font-bold">Coach dashboard</h1>
      <p className="mt-1 text-muted-foreground">{q.data.students.length} students · {upcoming.length} upcoming free trials</p>

      <h2 className="mt-12 text-2xl font-semibold">Free trials</h2>
      <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Day</th><th className="p-3">Player</th><th className="p-3">Age</th><th className="p-3">Phone</th><th className="p-3">Note</th><th className="p-3">Status</th></tr></thead>
          <tbody>
            {q.data.trials.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No trial bookings yet.</td></tr>}
            {q.data.trials.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="p-3 font-medium">{fmt(t.preferred_date)}</td>
                <td className="p-3">{t.full_name}</td>
                <td className="p-3">{t.age}</td>
                <td className="p-3"><a className="text-primary underline" href={`tel:${t.phone}`}>{t.phone}</a></td>
                <td className="max-w-[16rem] p-3 text-muted-foreground">{t.message}</td>
                <td className="p-3">
                  <select aria-label={`Status for ${t.full_name}`} className="rounded border bg-background px-2 py-1" value={t.status} onChange={(e) => stM.mutate({ data: { id: t.id, status: e.target.value as "upcoming" } })}>
                    <option value="upcoming">Coming</option><option value="attended">Attended</option><option value="no_show">No-show</option><option value="joined">Joined</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 text-2xl font-semibold">Students</h2>
      <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Name</th><th className="p-3">Phone</th><th className="p-3">Joined</th><th className="p-3">Months</th><th className="p-3">Fee due</th><th className="p-3"></th></tr></thead>
          <tbody>
            {q.data.students.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No students have logged in yet.</td></tr>}
            {q.data.students.map((s) => {
              const left = daysUntilDue(s.joined_on, s.last_paid_on, today);
              return (
                <tr key={s.id} className="border-t">
                  <td className="p-3 font-medium">{s.full_name}<div className="text-xs text-muted-foreground">{s.email}</div></td>
                  <td className="p-3">{s.phone ?? "—"}</td>
                  <td className="p-3">{fmt(s.joined_on)}</td>
                  <td className="p-3">{monthsPracticing(s.joined_on, today)}</td>
                  <td className="p-3">{fmt(nextDueDate(s.joined_on, s.last_paid_on))} {left < 0 ? <Badge variant="destructive">Overdue</Badge> : left <= 3 ? <Badge>Due soon</Badge> : null}</td>
                  <td className="p-3"><Button size="sm" variant="outline" disabled={payM.isPending} onClick={() => payM.mutate({ data: { id: s.id, paid_on: today } })}>Mark paid today</Button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
