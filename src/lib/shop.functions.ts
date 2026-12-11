import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  placeOrderSchema,
  ORDER_RATE_LIMIT_COUNT,
  ORDER_RATE_LIMIT_HOURS,
  ORDER_DUPLICATE_MINUTES,
  MAX_QTY_PER_LINE,
  MAX_LINES_PER_ORDER,
  orderWhatsappLink,
  type OrderLineSnapshot,
} from "@/lib/shop-validation";
import type { SupabaseClient } from "@supabase/supabase-js";

// Use a type alias that accepts the shop tables the Database type doesn't know about yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any>;

async function shopClient(): Promise<AnyClient> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as AnyClient;
}

// ─── Public ──────────────────────────────────────────────────────────────────

export const getProducts = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const db = await shopClient();
    const { data, error } = await db
      .from("shop_products")
      .select("id,name,description,price_inr,category,image_url,in_stock,sort_order")
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (error) {
      console.error("[shop] getProducts error:", error.message);
      return [] as Array<{ id: string; name: string; description: string; price_inr: number; category: string; image_url: string; in_stock: boolean; sort_order: number }>;
    }
    return (data ?? []) as Array<{
      id: string; name: string; description: string; price_inr: number;
      category: string; image_url: string; in_stock: boolean; sort_order: number;
    }>;
  } catch (err) {
    console.error("[shop] getProducts threw:", err instanceof Error ? err.message : String(err));
    return [] as Array<{ id: string; name: string; description: string; price_inr: number; category: string; image_url: string; in_stock: boolean; sort_order: number }>;
  }
});

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => placeOrderSchema.parse(d))
  .handler(async ({ data }) => {
    const db = await shopClient();

    // Rate limit by phone
    const cutoffRate = new Date(Date.now() - ORDER_RATE_LIMIT_HOURS * 60 * 60 * 1000).toISOString();
    const { count: recentCount } = await db
      .from("shop_orders")
      .select("id", { count: "exact", head: true })
      .eq("phone", data["phone"])
      .gte("created_at", cutoffRate);
    if ((recentCount ?? 0) >= ORDER_RATE_LIMIT_COUNT) {
      throw new Error(`ORDER_RATE_LIMIT: Too many orders`);
    }

    // Duplicate check (same phone + same items JSON within a few minutes)
    const cutoffDup = new Date(Date.now() - ORDER_DUPLICATE_MINUTES * 60 * 1000).toISOString();
    const itemsKey = JSON.stringify(
      data["items"].map((i: { product_id: string; qty: number }) => ({ product_id: i.product_id, qty: i.qty }))
        .sort((a: { product_id: string }, b: { product_id: string }) => a.product_id.localeCompare(b.product_id))
    );
    const { data: recents } = await db
      .from("shop_orders")
      .select("items")
      .eq("phone", data["phone"])
      .gte("created_at", cutoffDup);
    if ((recents ?? []).some((r: { items: OrderLineSnapshot[] }) => {
      const existing = JSON.stringify(
        r.items.map((i) => ({ product_id: i.product_id, qty: i.qty }))
          .sort((a, b) => a.product_id.localeCompare(b.product_id))
      );
      return existing === itemsKey;
    })) {
      throw new Error("ORDER_DUPLICATE: Duplicate order");
    }

    // Validate qty bounds per line
    if (data["items"].some((i: { qty: number }) => i.qty < 1 || i.qty > MAX_QTY_PER_LINE)) {
      throw new Error("Invalid quantity");
    }
    if (data["items"].length > MAX_LINES_PER_ORDER) {
      throw new Error("Too many items");
    }

    // Re-read prices from DB, validate active + in_stock
    const ids = data["items"].map((i: { product_id: string }) => i.product_id);
    const { data: products, error: pErr } = await db
      .from("shop_products")
      .select("id,name,price_inr,in_stock,active")
      .in("id", ids);
    if (pErr || !products) throw new Error("Could not validate products");

    for (const item of data["items"] as Array<{ product_id: string; qty: number }>) {
      const p = (products as Array<{ id: string; active: boolean; in_stock: boolean }>)
        .find((p) => p.id === item.product_id);
      if (!p || !p.active) throw new Error("INACTIVE_PRODUCT");
      if (!p.in_stock) throw new Error("OUT_OF_STOCK");
    }

    // Build snapshot with server-side prices
    const snapshot: OrderLineSnapshot[] = (data["items"] as Array<{ product_id: string; qty: number }>).map((item) => {
      const p = (products as Array<{ id: string; name: string; price_inr: number; in_stock: boolean; active: boolean }>)
        .find((p) => p.id === item.product_id)!;
      return { product_id: p.id, name: p.name, price_inr: p.price_inr, qty: item.qty };
    });
    const total = snapshot.reduce((sum, i) => sum + i.price_inr * i.qty, 0);

    // Insert order (service role bypasses RLS insert restriction)
    const { data: inserted, error: iErr } = await db
      .from("shop_orders")
      .insert({
        customer_name: (data["customer_name"] as string).trim(),
        phone: data["phone"] as string,
        note: (data["note"] as string) ?? "",
        items: snapshot,
        total_inr: total,
        consent: true,
      })
      .select("id,order_no")
      .single();
    if (iErr || !inserted) throw new Error("Could not save order");

    const ins = inserted as { id: string; order_no: string };
    const waLink = orderWhatsappLink({
      orderNo: ins.order_no,
      customerName: (data["customer_name"] as string).trim(),
      phone: data["phone"] as string,
      items: snapshot,
      total,
      note: (data["note"] as string) ?? "",
    });

    return { orderId: ins.id, orderNo: ins.order_no, total, waLink };
  });

// ─── Admin ────────────────────────────────────────────────────────────────────

type AuthContext = { supabase: SupabaseClient; userId: string };

const adminGuard = async (context: AuthContext) => {
  const { data: ok } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (ok !== true) throw new Error("Not allowed");
};

export const getAdminShopData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await adminGuard(context);
    const db = await shopClient();
    const [products, orders] = await Promise.all([
      db.from("shop_products").select("*").order("sort_order", { ascending: true }).order("name"),
      db.from("shop_orders").select("*").order("created_at", { ascending: false }),
    ]);
    if (products.error || orders.error) throw new Error("Could not load shop data");
    const unseenOrders = ((orders.data ?? []) as Array<{ seen: boolean; status: string }>)
      .filter((o) => !o.seen && o.status === "new").length;
    return { products: products.data ?? [], orders: orders.data ?? [], unseenOrders };
  });

export const upsertProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid().optional(),
      name: z.string().trim().min(1).max(200),
      description: z.string().trim().max(1000).default(""),
      price_inr: z.coerce.number().int().min(0),
      category: z.string().trim().max(100).default(""),
      image_url: z.string().trim().max(1000).default(""),
      in_stock: z.boolean().default(true),
      active: z.boolean().default(true),
      sort_order: z.coerce.number().int().default(0),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await adminGuard(context);
    const db = await shopClient();
    const { id, ...rest } = data;
    if (id) {
      const { error } = await db.from("shop_products").update(rest).eq("id", id);
      if (error) throw new Error("Could not update product");
    } else {
      const { error } = await db.from("shop_products").insert(rest);
      if (error) throw new Error("Could not create product");
    }
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await adminGuard(context);
    const db = await shopClient();
    const { error } = await db.from("shop_products").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete product");
    return { ok: true };
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid(),
      status: z.enum(["new", "confirmed", "ready", "completed", "cancelled"]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await adminGuard(context);
    const db = await shopClient();
    const { error } = await db.from("shop_orders").update({ status: data.status, seen: true }).eq("id", data.id);
    if (error) throw new Error("Could not update order status");
    return { ok: true };
  });

export const markOrderSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await adminGuard(context);
    const db = await shopClient();
    await db.from("shop_orders").update({ seen: true }).eq("id", data.id);
    return { ok: true };
  });

export const getShopUnseenCount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await adminGuard(context);
    const db = await shopClient();
    const { count } = await db
      .from("shop_orders")
      .select("id", { count: "exact", head: true })
      .eq("seen", false)
      .eq("status", "new");
    return { unseen: count ?? 0 };
  });
