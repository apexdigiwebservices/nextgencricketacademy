export const ACADEMY = {
  name: "NextGen Cricket Academy",
  short: "NextGen",
  coachName: "Coach Pravin",
  upiId: "pravinpkalyankar-1@okhdfcbank",
  whatsappNumber: "919325786808", // digits only, with country code
  phoneDisplay: "+91 93257 86808",
  address: "NextGen Cricket Academy, Pune",
  mapsUrl: "https://maps.app.goo.gl/meZtnsVd4pA8w6oQA",
  youtubeUrl: "https://youtube.com/@nextgencricketacademypune",
  siteUrl: "https://nextgencricketclub.in",
  coachEmail: "nextgencricketacademy@gmail.com",
};

export function upiLink(amount: number, note: string): string {
  const p = new URLSearchParams({ pa: ACADEMY.upiId, pn: ACADEMY.name, am: String(amount), cu: "INR", tn: note });
  return `upi://pay?${p.toString()}`;
}

export function whatsappLink(text: string): string {
  return `https://wa.me/${ACADEMY.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
