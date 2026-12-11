import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { ShoppingCart, Plus, Minus, Trash2, MessageCircle, X } from "lucide-react";
import { getProducts, placeOrder } from "@/lib/shop.functions";
import { formatInr, orderErrorMessage, ORDER_CONSENT_ERROR } from "@/lib/shop-validation";
import { upiLink, whatsappLink, ACADEMY } from "@/lib/academy-config";
import { pageHead } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/shop")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "Shop — NextGen Cricket Academy",
      "Browse cricket bats, balls, gloves, kits and practice gear from NextGen Cricket Academy Pune. Order online, pay the coach directly.",
      "/shop",
    ),
  component: ShopPage,
});

// ─── Cart helpers ────────────────────────────────────────────────────────────

interface CartItem {
  product_id: string;
  name: string;
  price_inr: number;
  qty: number;
}

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem("ngca_cart");
    if (!raw) return [];
    return JSON.parse(raw) as CartItem[];
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  try {
    localStorage.setItem("ngca_cart", JSON.stringify(items));
  } catch {}
}

function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => { setItems(readCart()); }, []);

  const add = useCallback((product: { id: string; name: string; price_inr: number }) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      const next = existing
        ? prev.map((i) => i.product_id === product.id ? { ...i, qty: Math.min(20, i.qty + 1) } : i)
        : [...prev, { product_id: product.id, name: product.name, price_inr: product.price_inr, qty: 1 }];
      writeCart(next);
      return next;
    });
  }, []);

  const remove = useCallback((product_id: string) => {
    setItems((prev) => { const next = prev.filter((i) => i.product_id !== product_id); writeCart(next); return next; });
  }, []);

  const setQty = useCallback((product_id: string, qty: number) => {
    setItems((prev) => {
      const next = qty < 1 ? prev.filter((i) => i.product_id !== product_id) : prev.map((i) => i.product_id === product_id ? { ...i, qty: Math.min(20, qty) } : i);
      writeCart(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => { setItems([]); writeCart([]); }, []);
  const total = items.reduce((s, i) => s + i.price_inr * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return { items, add, remove, setQty, clear, total, count };
}

// ─── Product types ────────────────────────────────────────────────────────────

type Product = { id: string; name: string; description: string; price_inr: number; category: string; image_url: string; in_stock: boolean };

// ─── Page ─────────────────────────────────────────────────────────────────────

function ShopPage() {
  const loadProducts = useServerFn(getProducts);
  const q = useQuery({ queryKey: ["shop-products"], queryFn: () => loadProducts() });
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [category, setCategory] = useState("All");
  const [confirmed, setConfirmed] = useState<{ orderNo: string; total: number; waLink: string } | null>(null);

  const products: Product[] = (q.data ?? []) as unknown as Product[];
  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort()];
  const filtered = category === "All" ? products : products.filter((p) => p.category === category);

  if (confirmed) {
    return <ConfirmationScreen {...confirmed} onDone={() => setConfirmed(null)} />;
  }

  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-primary">Academy gear</p>
          <h1 className="mt-2 text-5xl font-bold">Shop</h1>
        </div>
        <Button variant="outline" onClick={() => setCartOpen(true)} className="relative gap-2">
          <ShoppingCart className="h-4 w-4" aria-hidden />
          Cart
          {cart.count > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground" aria-label={`${cart.count} items`}>
              {cart.count}
            </span>
          )}
        </Button>
      </div>

      {/* Category filters */}
      {categories.length > 1 && (
        <div className="mt-8 flex flex-wrap gap-2" role="list" aria-label="Filter by category">
          {categories.map((c) => (
            <button
              key={c}
              role="listitem"
              onClick={() => setCategory(c)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                category === c ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30 hover:border-primary"
              }`}
              aria-pressed={category === c}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Loading / empty */}
      {q.isPending && <p className="mt-16 text-center text-muted-foreground">Loading products…</p>}
      {q.isError && (
        <div className="mt-16 rounded-lg border bg-muted/30 px-6 py-14 text-center">
          <p className="text-xl font-semibold">Products coming soon.</p>
          <p className="mt-2 text-muted-foreground">Ask the coach on WhatsApp for what's available.</p>
          <Button asChild className="mt-6" variant="outline">
            <a href={whatsappLink(`Hi ${ACADEMY.coachName}, I'm looking for cricket gear. What's available?`)} target="_blank" rel="noreferrer">
              <MessageCircle className="mr-2 h-4 w-4" aria-hidden />
              Ask on WhatsApp
            </a>
          </Button>
        </div>
      )}
      {!q.isPending && !q.isError && filtered.length === 0 && (
        <div className="mt-16 rounded-lg border bg-muted/30 px-6 py-14 text-center">
          <p className="text-xl font-semibold">Products coming soon.</p>
          <p className="mt-2 text-muted-foreground">Ask the coach on WhatsApp.</p>
          <Button asChild className="mt-6" variant="outline">
            <a href={whatsappLink(`Hi ${ACADEMY.coachName}, I'm looking for cricket gear. What's available?`)} target="_blank" rel="noreferrer">
              <MessageCircle className="mr-2 h-4 w-4" aria-hidden />
              Ask on WhatsApp
            </a>
          </Button>
        </div>
      )}

      {/* Product grid */}
      {filtered.length > 0 && (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Products">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={() => { cart.add(p); toast.success(`${p.name} added to cart`); }} />
          ))}
        </ul>
      )}

      {/* Cart drawer */}
      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        cart={cart}
        onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }}
      />

      {/* Checkout sheet */}
      <CheckoutSheet
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        cart={cart}
        onConfirmed={(res) => {
          cart.clear();
          setCheckoutOpen(false);
          setConfirmed(res);
        }}
      />
    </section>
  );
}

// ─── Product card ─────────────────────────────────────────────────────────────

function ProductCard({ product, onAdd }: { product: Product; onAdd: () => void }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {product.image_url && !imgErr ? (
          <img
            src={product.image_url}
            alt={product.name}
            width={400}
            height={300}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl" aria-hidden>🏏</div>
        )}
        {!product.in_stock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
            <Badge variant="secondary" className="text-sm">Out of stock</Badge>
          </div>
        )}
        {product.category && (
          <Badge className="absolute left-2 top-2 text-xs" variant="secondary">{product.category}</Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-semibold leading-snug">{product.name}</h2>
        {product.description && <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>}
        <p className="mt-auto pt-2 text-lg font-bold text-primary">{formatInr(product.price_inr)}</p>
        <Button onClick={onAdd} disabled={!product.in_stock} className="mt-1 w-full" size="sm" aria-label={`Add ${product.name} to cart`}>
          {product.in_stock ? "Add to cart" : "Out of stock"}
        </Button>
      </div>
    </li>
  );
}

// ─── Cart drawer ─────────────────────────────────────────────────────────────

function CartDrawer({ open, onOpenChange, cart, onCheckout }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  cart: ReturnType<typeof useCart>;
  onCheckout: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex h-full w-full max-w-sm flex-col overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Your cart</SheetTitle>
        </SheetHeader>
        {cart.items.length === 0 ? (
          <p className="mt-6 text-center text-muted-foreground">Your cart is empty.</p>
        ) : (
          <ul className="mt-4 flex-1 space-y-4" aria-label="Cart items">
            {cart.items.map((item) => (
              <li key={item.product_id} className="flex items-start gap-3 rounded-lg border p-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm leading-snug">{item.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{formatInr(item.price_inr)} each</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${item.name} quantity`}
                    onClick={() => cart.setQty(item.product_id, item.qty - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Minus className="h-3 w-3" aria-hidden />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold">{item.qty}</span>
                  <button
                    type="button"
                    aria-label={`Increase ${item.name} quantity`}
                    onClick={() => cart.setQty(item.product_id, item.qty + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Plus className="h-3 w-3" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => cart.remove(item.product_id)}
                    className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {cart.items.length > 0 && (
          <div className="mt-auto border-t pt-4 space-y-3">
            <div className="flex items-center justify-between font-semibold">
              <span>Total</span>
              <span>{formatInr(cart.total)}</span>
            </div>
            <Button className="w-full" onClick={onCheckout}>Checkout</Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Checkout sheet ───────────────────────────────────────────────────────────

function CheckoutSheet({ open, onOpenChange, cart, onConfirmed }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  cart: ReturnType<typeof useCart>;
  onConfirmed: (res: { orderNo: string; total: number; waLink: string }) => void;
}) {
  const submit = useServerFn(placeOrder);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: (res) => onConfirmed(res),
    onError: (e: Error) => toast.error(orderErrorMessage(e.message)),
  });

  const handleSubmit = (evt: React.FormEvent) => {
    evt.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs["name"] = "Enter your name";
    if (!/^[0-9+\-\s]{8,16}$/.test(phone.trim())) errs["phone"] = "Enter a valid phone number";
    if (!consent) errs["consent"] = ORDER_CONSENT_ERROR;
    if (cart.items.length === 0) { toast.error("Your cart is empty"); return; }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    mutation.mutate({
      data: {
        customer_name: name.trim(),
        phone: phone.trim(),
        note: note.trim(),
        items: cart.items.map((i) => ({ product_id: i.product_id, qty: i.qty })),
        consent: true,
      },
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex h-full w-full max-w-sm flex-col overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Checkout</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
          <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-1">
            {cart.items.map((i) => (
              <div key={i.product_id} className="flex justify-between gap-2">
                <span>{i.name} ×{i.qty}</span>
                <span className="font-medium">{formatInr(i.price_inr * i.qty)}</span>
              </div>
            ))}
            <div className="border-t pt-1 mt-1 flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatInr(cart.total)}</span>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="co-name">Full name *</Label>
            <Input id="co-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={200} aria-required aria-describedby={errors["name"] ? "co-name-err" : undefined} />
            {errors["name"] && <p id="co-name-err" className="text-xs text-destructive">{errors["name"]}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="co-phone">Phone *</Label>
            <Input id="co-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" maxLength={20} aria-required aria-describedby={errors["phone"] ? "co-phone-err" : undefined} />
            {errors["phone"] && <p id="co-phone-err" className="text-xs text-destructive">{errors["phone"]}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="co-note">Note <span className="text-muted-foreground font-normal">(optional — size, colour, collection notes)</span></Label>
            <Textarea id="co-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} />
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="co-consent"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-muted-foreground accent-primary"
              aria-describedby={errors["consent"] ? "co-consent-err" : undefined}
            />
            <label htmlFor="co-consent" className="text-sm leading-snug">
              I agree to share my name and phone number with NextGen Cricket Academy to fulfil this order. Payment is made to the coach by UPI or cash when the order is confirmed.
            </label>
          </div>
          {errors["consent"] && <p id="co-consent-err" className="text-xs text-destructive -mt-2">{errors["consent"]}</p>}

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Placing order…" : "Place order"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">No online payment now. The coach will confirm on WhatsApp.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}

// ─── Confirmation ─────────────────────────────────────────────────────────────

function ConfirmationScreen({ orderNo, total, waLink, onDone }: { orderNo: string; total: number; waLink: string; onDone: () => void }) {
  return (
    <section className="mx-auto max-w-md px-5 py-24 text-center">
      <div className="text-5xl" aria-hidden>✅</div>
      <h1 className="mt-6 text-3xl font-bold">Order received!</h1>
      <p className="mt-2 text-lg font-medium text-primary">{orderNo}</p>
      <p className="mt-4 text-muted-foreground">
        The coach will confirm your order on WhatsApp. Payment is made to the coach by UPI or cash when the order is confirmed.
      </p>

      <div className="mt-8 rounded-lg border bg-muted/30 p-5 text-left space-y-3">
        <p className="font-semibold">Order total: {formatInr(total)}</p>
        <Button asChild className="w-full gap-2">
          <a href={waLink} target="_blank" rel="noreferrer">
            <MessageCircle className="h-4 w-4" aria-hidden />
            Send order on WhatsApp
          </a>
        </Button>
        <p className="text-xs text-muted-foreground">Your order is already saved. Tap the button above to send the details to the coach on WhatsApp.</p>
      </div>

      <div className="mt-6 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Optional: Pay now by UPI</p>
        <p className="mt-1 mb-3">You can also pay the coach directly via UPI now. This is optional — cash on collection is fine too.</p>
        <Button asChild variant="outline" size="sm">
          <a href={upiLink(total, `Order ${orderNo} - NextGen Cricket Academy`)} target="_blank" rel="noreferrer">
            Pay {formatInr(total)} via UPI
          </a>
        </Button>
        <p className="mt-2 text-xs">This is a manual UPI payment to the coach's account. It is not processed by this website.</p>
      </div>

      <Button variant="ghost" className="mt-8" onClick={onDone}>Back to shop</Button>
    </section>
  );
}
