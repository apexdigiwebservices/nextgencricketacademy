import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Phone, MessageCircle, MapPin, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ACADEMY, whatsappLink } from "@/lib/academy-config";
import { pageHead } from "@/lib/seo";
import { contactSchema, buildContactWhatsAppText } from "@/lib/contact";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "Contact — NextGen Cricket Academy",
      "Get in touch with NextGen Cricket Academy Pune. Message Coach Pravin on WhatsApp, call, or ask a question via the contact form. No data is stored.",
      "/contact",
    ),
  component: ContactPage,
});

const contactBtnCls =
  "flex min-h-[44px] items-center gap-3 rounded-md border bg-card px-4 py-2 text-sm transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function ContactPage() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const phone = typeof raw["phone"] === "string" && raw["phone"].trim() ? raw["phone"] : undefined;
    const parsed = contactSchema.safeParse({ name: raw["name"], phone, question: raw["question"] });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] = i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    const text = buildContactWhatsAppText(parsed.data.name, parsed.data.question, parsed.data.phone);
    window.open(`https://wa.me/${ACADEMY.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank", "noreferrer");
    setSubmitted(true);
  };

  const field = (name: string, label: string, el: React.ReactNode) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {el}
      {errors[name] && <p className="text-sm text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <>
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2">
      <div>
        <p className="text-sm uppercase tracking-[0.25em] text-primary">Get in touch</p>
        <h1 className="mt-3 text-5xl font-bold">Contact</h1>
        <p className="mt-5 text-lg text-muted-foreground">
          Ask Coach Pravin a question directly on WhatsApp. Fill in the form and it opens a pre-filled message — nothing is stored.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <a href={`tel:+${ACADEMY.whatsappNumber}`} className={contactBtnCls}>
            <Phone className="h-4 w-4 shrink-0 text-primary" />{ACADEMY.phoneDisplay}
          </a>
          <a
            href={whatsappLink("Hi Coach Pravin, I have a question about NextGen Cricket Academy.")}
            target="_blank"
            rel="noreferrer"
            className={contactBtnCls}
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-primary" />WhatsApp
          </a>
          <a href={ACADEMY.mapsUrl} target="_blank" rel="noreferrer" className={contactBtnCls}>
            <MapPin className="h-4 w-4 shrink-0 text-primary" />Get directions
          </a>
          <a href={ACADEMY.youtubeUrl} target="_blank" rel="noreferrer" className={contactBtnCls}>
            <Youtube className="h-4 w-4 shrink-0 text-primary" />YouTube channel
          </a>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Nothing you enter in the form is stored. See our{" "}
          <Link to="/privacy" className="underline underline-offset-2 hover:opacity-80">privacy notice</Link>.
        </p>
      </div>
      <div>
        {submitted ? (
          <div className="rounded-lg border bg-card p-7 text-center">
            <MessageCircle className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-4 text-xl font-semibold">WhatsApp is open in a new tab</h2>
            <p className="mt-2 text-muted-foreground">If it didn't open, tap the WhatsApp button on the left.</p>
            <Button className="mt-6" onClick={() => setSubmitted(false)}>Ask another question</Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5 rounded-lg border bg-card p-7" noValidate>
            {field("name", "Your name", <Input id="name" name="name" maxLength={100} />)}
            {field("phone", "Phone number (optional)", <Input id="phone" name="phone" type="tel" maxLength={20} />)}
            {field(
              "question",
              "What would you like to ask?",
              <Textarea id="question" name="question" maxLength={500} rows={4} />,
            )}
            <p className="text-xs text-muted-foreground">
              Nothing you enter here is stored.{" "}
              <Link to="/privacy" className="underline underline-offset-2">Privacy notice</Link>.
            </p>
            <Button type="submit" size="lg" className="w-full">Send on WhatsApp</Button>
          </form>
        )}
      </div>
    </section>

    <div className="border-t">
      <iframe
        title="NextGen Cricket Academy location"
        src={ACADEMY.mapsEmbed}
        width="100%"
        height="380"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="block w-full border-0"
        aria-label="Map showing NextGen Cricket Academy in Pune"
      />
    </div>
    </>
  );
}
