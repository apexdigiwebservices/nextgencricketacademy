import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { getAdminData, markEnrollmentSeen, markPaid, setTrialStatus, updateStudent, updateFeeSettings } from "@/lib/academy.functions";
import { useFeeSettings } from "@/lib/fee-settings";
import { DEFAULT_FEE_INR, DEFAULT_CYCLE_DAYS } from "@/lib/fees";
import { getAdminShopData, upsertProduct, deleteProduct, setOrderStatus, markOrderSeen } from "@/lib/shop.functions";
import { formatInr, customerWhatsappLink } from "@/lib/shop-validation";
import { pageHead } from "@/lib/seo";
import { ACADEMY } from "@/lib/academy-config";
import { unseenCount, welcomeWhatsappLink } from "@/lib/enrollment";
import { startSignIn } from "@/lib/sign-in";
import { daysUntilDue, monthsPracticing, nextDueDate, todayIso } from "@/lib/fees";
import { supabase } from "@/integrations/supabase/client";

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
  const [tab, setTab] = useState<"academy" | "shop">("academy");
  if (tab === "shop") return <ShopAdminArea onBack={() => setTab("academy")} />;
  return <AcademyAdminArea onShop={() => setTab("shop")} />;
}

function FeesCard() {
  const { feeInr, cycleDays } = useFeeSettings();
  const qc = useQueryClient();
  const saveFn = useServerFn(updateFeeSettings);
  const [inputFee, setInputFee] = useState(String(feeInr));
  const [inputCycle, setInputCycle] = useState(String(cycleDays));
  const [confirm, setConfirm] = useState(false);

  const saveM = useMutation({
    mutationFn: saveFn,
    onSuccess: () => {
      toast.success("Fee settings saved");
      void qc.invalidateQueries({ queryKey: ["fee-settings"] });
      setConfirm(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const feeNum = parseInt(inputFee, 10);
  const cycleNum = parseInt(inputCycle, 10);
  const valid = !isNaN(feeNum) && feeNum >= 100 && feeNum <= 100_000 && !isNaN(cycleNum) && cycleNum >= 7 && cycleNum <= 90;
  const unchanged = feeNum === feeInr && cycleNum === cycleDays;

  return (
    <div className="mt-8 rounded-lg border bg-card p-6">
      <h2 className="text-2xl font-semibold">Fee settings</h2>
      <p className="mt-1 text-sm text-muted-foreground">Current fee: ₹{feeInr.toLocaleString("en-IN")} every {cycleDays} days</p>
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label htmlFor="fee-inr">Monthly fee (₹)</Label>
          <Input id="fee-inr" type="number" min={100} max={100000} value={inputFee} onChange={(e) => setInputFee(e.target.value)} className="w-36" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="fee-cycle">Cycle (days)</Label>
          <Input id="fee-cycle" type="number" min={7} max={90} value={inputCycle} onChange={(e) => setInputCycle(e.target.value)} className="w-28" />
        </div>
      </div>
      {!confirm ? (
        <Button className="mt-4" disabled={!valid || unchanged} onClick={() => setConfirm(true)}>Save</Button>
      ) : (
        <div className="mt-4 rounded border border-destructive/40 bg-destructive/5 p-4">
          <p className="text-sm font-medium">Change fee to ₹{feeNum.toLocaleString("en-IN")} every {cycleNum} days?</p>
          <p className="mt-1 text-xs text-muted-foreground">This affects the QR code and WhatsApp message shown to all students immediately.</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" disabled={saveM.isPending} onClick={() => saveM.mutate({ data: { feeInr: feeNum, cycleDays: cycleNum } })}>Confirm</Button>
            <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function AcademyAdminArea({ onShop }: { onShop: () => void }) {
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Coach dashboard{newCount > 0 && <Badge variant="destructive" className="ml-3 align-middle text-sm">{newCount} new</Badge>}</h1>
          <p className="mt-1 text-muted-foreground">{q.data.students.length} students · {newCount} new enrollments · {upcoming.length} upcoming free trials</p>
        </div>
        <Button variant="outline" onClick={onShop}>Shop orders</Button>
      </div>

      <div className="mt-6">
        <Input
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
          aria-label="Search students and trials"
        />
      </div>

      <FeesCard />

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

// ─── Shop admin ───────────────────────────────────────────────────────────────

type ShopProduct = {
  id: string; name: string; description: string; price_inr: number;
  category: string; image_url: string; in_stock: boolean; active: boolean; sort_order: number;
};
type ShopOrder = {
  id: string; order_no: string; customer_name: string; phone: string;
  note: string; items: { product_id: string; name: string; price_inr: number; qty: number }[];
  total_inr: number; status: string; seen: boolean; created_at: string;
};

const ORDER_STATUSES = ["new", "confirmed", "ready", "completed", "cancelled"] as const;

function ShopAdminArea({ onBack }: { onBack: () => void }) {
  const load = useServerFn(getAdminShopData);
  const upsert = useServerFn(upsertProduct);
  const del = useServerFn(deleteProduct);
  const setStatus = useServerFn(setOrderStatus);
  const markSeen = useServerFn(markOrderSeen);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-shop"], queryFn: () => load() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-shop"] });

  const upsertM = useMutation({ mutationFn: upsert, onSuccess: () => { toast.success("Product saved"); setEditProduct(null); void refresh(); }, onError: (e: Error) => toast.error(e.message) });
  const delM = useMutation({ mutationFn: del, onSuccess: () => { toast.success("Product deleted"); void refresh(); }, onError: (e: Error) => toast.error(e.message) });
  const statusM = useMutation({ mutationFn: setStatus, onSuccess: refresh, onError: (e: Error) => toast.error(e.message) });
  const seenM = useMutation({ mutationFn: markSeen, onSuccess: refresh, onError: (e: Error) => toast.error(e.message) });

  const [editProduct, setEditProduct] = useState<Partial<ShopProduct> | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  if (q.isPending) return <p className="px-5 py-28 text-center text-muted-foreground">Loading…</p>;
  if (q.isError) return (
    <section className="mx-auto max-w-2xl px-5 py-28 text-center">
      <h2 className="text-2xl font-bold">Shop tables not set up yet</h2>
      <p className="mt-3 text-muted-foreground">Run <code className="rounded bg-muted px-1 py-0.5 text-sm">docs/shop-schema.sql</code> then <code className="rounded bg-muted px-1 py-0.5 text-sm">docs/shop-seed.sql</code> in your Supabase SQL editor, then reload this page.</p>
      <Button className="mt-6" variant="outline" onClick={onBack}>← Back to Academy</Button>
    </section>
  );

  const products: ShopProduct[] = q.data.products as unknown as ShopProduct[];
  const orders: ShopOrder[] = q.data.orders as unknown as ShopOrder[];
  const unseenOrders = q.data.unseenOrders as number;

  const q2 = orderSearch.trim().toLowerCase();
  const filteredOrders = q2 ? orders.filter((o) => o.customer_name.toLowerCase().includes(q2) || o.phone.includes(q2) || o.order_no.toLowerCase().includes(q2)) : orders;

  const handleImageUpload = async (productId: string, file: File) => {
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be under 5 MB"); return; }
    setUploadingId(productId);
    try {
      // Compress in-browser via canvas
      const compressed = await compressImage(file, 300 * 1024);
      const ext = compressed.type.includes("png") ? "png" : "jpg";
      const path = `products/${productId}.${ext}`;
      const { error } = await supabase.storage.from("shop").upload(path, compressed, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("shop").getPublicUrl(path);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await upsert({ data: { id: productId, image_url: data.publicUrl } as any });
      toast.success("Image uploaded");
      void refresh();
    } catch (e: unknown) {
      toast.error("Could not upload image");
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold">
          Shop
          {unseenOrders > 0 && <Badge variant="destructive" className="ml-3 align-middle text-sm">{unseenOrders} new</Badge>}
        </h1>
        <Button variant="outline" onClick={onBack}>← Academy</Button>
      </div>

      {/* Product management */}
      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold">Products</h2>
          <Button size="sm" onClick={() => setEditProduct({})}>Add product</Button>
        </div>

        {editProduct !== null && (
          <ProductForm
            initial={editProduct}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onSave={(data) => upsertM.mutate({ data: data as any })}
            onCancel={() => setEditProduct(null)}
            isPending={upsertM.isPending}
          />
        )}

        <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted text-left">
              <tr><th className="p-3">Name</th><th className="p-3">Price</th><th className="p-3">Category</th><th className="p-3">Stock</th><th className="p-3">Active</th><th className="p-3"></th></tr>
            </thead>
            <tbody>
              {products.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No products yet.</td></tr>}
              {products.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{p.description}</p>
                  </td>
                  <td className="p-3 font-medium">{formatInr(p.price_inr)}</td>
                  <td className="p-3 text-muted-foreground">{p.category || "—"}</td>
                  <td className="p-3"><Badge variant={p.in_stock ? "default" : "secondary"}>{p.in_stock ? "In stock" : "Out of stock"}</Badge></td>
                  <td className="p-3"><Badge variant={p.active ? "default" : "secondary"}>{p.active ? "Active" : "Hidden"}</Badge></td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditProduct(p)}>Edit</Button>
                      <label className="cursor-pointer">
                        <span className="inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-medium hover:bg-muted cursor-pointer">
                          {uploadingId === p.id ? "Uploading…" : "Image"}
                        </span>
                        <input type="file" accept="image/*" className="sr-only" disabled={uploadingId !== null} onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleImageUpload(p.id, f); e.target.value = ""; }} />
                      </label>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={delM.isPending} onClick={() => { if (confirm(`Delete "${p.name}"?`)) delM.mutate({ data: { id: p.id } }); }}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Orders */}
      <div className="mt-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold">Orders{unseenOrders > 0 && <Badge variant="destructive" className="ml-3 align-middle text-sm">{unseenOrders} new</Badge>}</h2>
          <Button size="sm" variant="outline" onClick={() => downloadOrdersCSV(orders)}>Download CSV</Button>
        </div>
        <div className="mt-3">
          <Input placeholder="Search by name, phone or order number…" value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} className="max-w-sm" aria-label="Search orders" />
        </div>
        <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[800px] text-sm">
            <thead className="bg-muted text-left">
              <tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Time</th><th className="p-3"></th></tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">{orderSearch ? "No matches." : "No orders yet."}</td></tr>}
              {filteredOrders.map((o) => (
                <tr key={o.id} className={`border-t ${!o.seen && o.status === "new" ? "bg-destructive/5" : ""}`}>
                  <td className="p-3 font-medium">
                    {!o.seen && o.status === "new" && <Badge variant="destructive" className="mb-1 text-xs">New</Badge>}
                    <div>{o.order_no}</div>
                  </td>
                  <td className="p-3">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{o.phone}</p>
                  </td>
                  <td className="p-3 max-w-[200px]">
                    <ul className="space-y-0.5 text-xs">
                      {o.items.map((i, idx) => <li key={idx}>{i.name} ×{i.qty}</li>)}
                    </ul>
                    {o.note && <p className="mt-1 text-xs text-muted-foreground italic">"{o.note}"</p>}
                  </td>
                  <td className="p-3 font-semibold">{formatInr(o.total_inr)}</td>
                  <td className="p-3">
                    <select
                      aria-label={`Status for ${o.order_no}`}
                      className="rounded border bg-background px-2 py-1 text-xs"
                      value={o.status}
                      onChange={(e) => { statusM.mutate({ data: { id: o.id, status: e.target.value as "new" } }); }}
                    >
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="p-3">
                    <div className="flex flex-col gap-1">
                      <Button asChild size="sm" variant="outline">
                        <a href={customerWhatsappLink(o.phone, o.order_no)} target="_blank" rel="noreferrer">WhatsApp</a>
                      </Button>
                      {!o.seen && <Button size="sm" variant="ghost" disabled={seenM.isPending} onClick={() => seenM.mutate({ data: { id: o.id } })}>Mark seen</Button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

type ProductFormData = {
  id?: string; name: string; description: string; price_inr: number;
  category: string; image_url: string; in_stock: boolean; active: boolean; sort_order: number;
};

function ProductForm({ initial, onSave, onCancel, isPending }: {
  initial: Partial<ShopProduct>;
  onSave: (data: ProductFormData) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [name, setName] = useState(initial.name ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [priceStr, setPriceStr] = useState(initial.price_inr !== undefined ? String(initial.price_inr) : "");
  const [category, setCategory] = useState(initial.category ?? "");
  const [inStock, setInStock] = useState(initial.in_stock ?? true);
  const [active, setActive] = useState(initial.active ?? true);
  const [sortOrder, setSortOrder] = useState(initial.sort_order !== undefined ? String(initial.sort_order) : "0");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseInt(priceStr, 10);
    if (name.trim().length < 1) { toast.error("Enter a product name"); return; }
    if (isNaN(price) || price < 0) { toast.error("Enter a valid price"); return; }
    onSave({
      ...(initial.id ? { id: initial.id } : {}),
      name: name.trim(),
      description: description.trim(),
      price_inr: price,
      category: category.trim(),
      image_url: initial.image_url ?? "",
      in_stock: inStock,
      active,
      sort_order: parseInt(sortOrder, 10) || 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-lg border bg-card p-5 space-y-4">
      <h3 className="font-semibold">{initial.id ? "Edit product" : "New product"}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="p-name">Name *</Label>
          <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-price">Price (INR) *</Label>
          <Input id="p-price" type="number" min={0} value={priceStr} onChange={(e) => setPriceStr(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-category">Category</Label>
          <Input id="p-category" value={category} onChange={(e) => setCategory(e.target.value)} maxLength={100} placeholder="e.g. Bat, Ball, Kit…" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-sort">Sort order</Label>
          <Input id="p-sort" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="p-desc">Description</Label>
          <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={2} />
        </div>
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="h-4 w-4 rounded accent-primary" />
            In stock
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 rounded accent-primary" />
            Active (visible)
          </label>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save"}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

function downloadOrdersCSV(orders: ShopOrder[]) {
  const esc = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const headers = ["Order No", "Customer", "Phone", "Items", "Total (INR)", "Status", "Note", "Date"];
  const rows = orders.map((o) => [
    o.order_no,
    o.customer_name,
    o.phone,
    o.items.map((i) => `${i.name} ×${i.qty}`).join("; "),
    o.total_inr,
    o.status,
    o.note,
    new Date(o.created_at).toLocaleDateString("en-IN"),
  ]);
  const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "shop-orders.csv";
  a.click();
  URL.revokeObjectURL(url);
}

async function compressImage(file: File, maxBytes: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const MAX_DIM = 800;
      let { width, height } = img;
      if (width > MAX_DIM || height > MAX_DIM) {
        const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, width, height);
      let quality = 0.85;
      const tryCompress = () => {
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error("compress")); return; }
          if (blob.size <= maxBytes || quality <= 0.3) { resolve(blob); return; }
          quality -= 0.1;
          tryCompress();
        }, "image/jpeg", quality);
      };
      tryCompress();
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("load")); };
    img.src = url;
  });
}
