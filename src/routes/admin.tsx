import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getAdminData, markEnrollmentSeen, markPaid, setTrialStatus, updateStudent } from "@/lib/academy.functions";
import { pageHead } from "@/lib/seo";
import { ACADEMY } from "@/lib/academy-config";
import { unseenCount, welcomeWhatsappLink } from "@/lib/enrollment";
import { startSignIn } from "@/lib/sign-in";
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

function downloadCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function AdminPage() {
  const { data: session } = lovable.auth.useSession();
  const router = useRouter();
  if (!session) {
    return (
      <section className="mx-auto max-w-md px-5 py-28 text-center">
        <h1 className="text-4xl font-bold">Coach login</h1>
        <p className="mt-3 text-muted-foreground">This area is private to the academy.</p>
        <Button className="mt-8" size="lg" onClick={() => { startSignIn({ callbackURL: "/admin", errorCallbackURL: "/my", onDone: () => void router.invalidate() }); }}>Log in</Button>
      </section>
    );
  }
  return <AdminArea />;
}

function AdminArea() {
  const load = useServerFn(getAdminData);
  const pay = useServerFn(markPaid);
  const status = useServerFn(setTrialStatus);
  const seen = useServerFn(markEnrollmentSeen);
  const update = useServerFn(updateStudent);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin"], queryFn: () => load() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const payM = useMutation({ mutationFn: pay, onSuccess: () => { toast.success("Marked as paid"); void refresh(); }, onError: (e) => toast.error(e.message) });
  const seenM = useMutation({ mutationFn: seen, onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const stM = useMutation({ mutationFn: status, onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const updateM = useMutation({ mutationFn: update, onSuccess: () => { toast.success("Student updated"); setEditingId(null); void refresh(); }, onError: (e) => toast.error(e.message) });

  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");

  const startEdit = (id: string, name: string, phone: string | null) => {
    setEditingId(id);
    setEditName(name);
    setEditPhone(phone ?? "");
  };
  const cancelEdit = () => setEditingId(null);
  const saveEdit = (id: string) => {
    if (editName.trim().length < 2) { toast.error("Name must be at least 2 characters"); return; }
    updateM.mutate({ data: { id, full_name: editName.trim(), phone: editPhone.trim() } });
  };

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
  const fresh = q.data.students.filter((s) => !s.enrollment_seen);
  const newCount = unseenCount(q.data.students);
  const upcoming = q.data.trials.filter((t) => t.status === "upcoming");

  const q2 = search.trim().toLowerCase();
  const filteredStudents = q2
    ? q.data.students.filter((s) => s.full_name.toLowerCase().includes(q2) || (s.phone ?? "").includes(q2))
    : q.data.students;
  const filteredTrials = q2
    ? q.data.trials.filter((t) => t.full_name.toLowerCase().includes(q2) || t.phone.includes(q2))
    : q.data.trials;

  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="text-4xl font-bold">Coach dashboard{newCount > 0 && <Badge variant="destructive" className="ml-3 align-middle text-sm">{newCount} new</Badge>}</h1>
      <p className="mt-1 text-muted-foreground">{q.data.students.length} students · {newCount} new enrollments · {upcoming.length} upcoming free trials</p>

      <div className="mt-6">
        <Input
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
          aria-label="Search students and trials"
        />
      </div>

      <div className={`mt-8 rounded-lg border-2 p-6 ${fresh.length ? "border-destructive/60 bg-destructive/5" : "bg-card"}`}>
        <h2 className="text-2xl font-semibold">New enrollments</h2>
        {fresh.length === 0 ? (
          <p className="mt-2 text-muted-foreground">No new enrollments. You're all caught up.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {fresh.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)] gap-3 py-3 sm:flex sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium"><Badge variant="destructive" className="mr-2">New</Badge>{s.full_name}</p>
                  <p className="text-sm text-muted-foreground">{s.phone ?? "No phone"} · enrolled {fmt(s.created_at)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {s.phone && <Button asChild size="sm"><a href={welcomeWhatsappLink(s.phone, s.full_name, ACADEMY.coachName)} target="_blank" rel="noreferrer">Message on WhatsApp</a></Button>}
                  <Button size="sm" variant="outline" disabled={seenM.isPending} onClick={() => seenM.mutate({ data: { id: s.id } })}>Mark seen</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Free trials</h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCSV(
              "trials.csv",
              ["Date", "Player", "Age", "Phone", "Status", "Note"],
              q.data.trials.map((t) => [fmt(t.preferred_date), t.full_name, t.age, t.phone, t.status, t.message ?? ""]),
            )
          }
        >
          Download CSV
        </Button>
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Day</th><th className="p-3">Player</th><th className="p-3">Age</th><th className="p-3">Phone</th><th className="p-3">Note</th><th className="p-3">Status</th></tr></thead>
          <tbody>
            {filteredTrials.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">{search ? "No matches." : "No trial bookings yet."}</td></tr>}
            {filteredTrials.map((t) => (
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

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Students</h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCSV(
              "students.csv",
              ["Name", "Phone", "Email", "Joined", "Months", "Last Paid"],
              q.data.students.map((s) => [
                s.full_name,
                s.phone ?? "",
                s.email ?? "",
                s.joined_on,
                monthsPracticing(s.joined_on, today),
                s.last_paid_on ?? "",
              ]),
            )
          }
        >
          Download CSV
        </Button>
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Name</th><th className="p-3">Phone</th><th className="p-3">Joined</th><th className="p-3">Months</th><th className="p-3">Fee due</th><th className="p-3"></th></tr></thead>
          <tbody>
            {filteredStudents.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">{search ? "No matches." : "No students have logged in yet."}</td></tr>}
            {filteredStudents.map((s) => {
              const left = daysUntilDue(s.joined_on, s.last_paid_on, today);
              const editing = editingId === s.id;
              return (
                <tr key={s.id} className="border-t">
                  <td className="p-3">
                    {editing ? (
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-8 text-sm" aria-label="Edit name" maxLength={100} />
                    ) : (
                      <span className="font-medium">{s.full_name}</span>
                    )}
                    <div className="text-xs text-muted-foreground">{s.email}</div>
                  </td>
                  <td className="p-3">
                    {editing ? (
                      <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="h-8 text-sm" aria-label="Edit phone" maxLength={20} />
                    ) : (
                      s.phone ?? "—"
                    )}
                  </td>
                  <td className="p-3">{fmt(s.joined_on)}</td>
                  <td className="p-3">{monthsPracticing(s.joined_on, today)}</td>
                  <td className="p-3">{fmt(nextDueDate(s.joined_on, s.last_paid_on))} {left < 0 ? <Badge variant="destructive">Overdue</Badge> : left <= 3 ? <Badge>Due soon</Badge> : null}</td>
                  <td className="p-3">
                    {editing ? (
                      <div className="flex gap-2">
                        <Button size="sm" disabled={updateM.isPending} onClick={() => saveEdit(s.id)}>Save</Button>
                        <Button size="sm" variant="ghost" onClick={cancelEdit}>Cancel</Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" disabled={payM.isPending} onClick={() => payM.mutate({ data: { id: s.id, paid_on: today } })}>Mark paid today</Button>
                        <Button size="sm" variant="ghost" onClick={() => startEdit(s.id, s.full_name, s.phone ?? null)}>Edit</Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
