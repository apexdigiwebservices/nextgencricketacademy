export const ACADEMY = {
  name: "NextGen Cricket Academy",
  short: "NextGen",
  coachName: "Coach Pravin",
  upiId: "pravinpkalyankar-1@okhdfcbank",
  whatsappNumber: "919325786808", // digits only, with country code
  phoneDisplay: "+91 93257 86808",
  address: "NextGen Cricket Academy, Pune",
  mapsUrl: "https://www.google.com/maps/place/NextGen+Cricket+Academy/@18.5704853,73.7500667,17z/data=!4m6!3m5!1s0x3bc2b90039e50fc9:0xe02a23fb51a5195f!8m2!3d18.5704853!4d73.7500667!16s%2Fg%2F11yqlz1p_c",
  mapsEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3781.5!2d73.7500667!3d18.5704853!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2b90039e50fc9%3A0xe02a23fb51a5195f!2sNextGen%20Cricket%20Academy!5e0!3m2!1sen!2sin!4v1",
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
