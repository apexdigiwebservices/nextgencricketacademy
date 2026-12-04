// Replace with the coach's real details.
export const ACADEMY = {
  name: "NextGen Cricket Academy",
  short: "NextGen",
  coachName: "Coach Vikram Rathore",
  upiId: "nextgen.academy@upi",
  whatsappNumber: "919800000000", // digits only, with country code
  phoneDisplay: "+91 98000 00000",
  address: "NextGen Grounds, Sector 21, Your City",
};

export function upiLink(amount: number, note: string): string {
  const p = new URLSearchParams({ pa: ACADEMY.upiId, pn: ACADEMY.name, am: String(amount), cu: "INR", tn: note });
  return `upi://pay?${p.toString()}`;
}

export function whatsappLink(text: string): string {
  return `https://wa.me/${ACADEMY.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
