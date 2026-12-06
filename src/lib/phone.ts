/**
 * Phone numbers are the sign-in identifier, so every number is normalised the
 * same way in the browser and on the server before it is compared or stored:
 *   "+20 101 234 5678", "0020-1012345678", "٠١٠١٢٣٤٥٦٧٨" → "01012345678"
 * Egyptian mobiles are kept in their local 11-digit form; other countries as
 * "+<digits>".
 */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let d = input
    .trim()
    // Arabic-Indic and Persian digits typed on Arabic keyboards
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[\s().-]/g, "");
  const plus = d.startsWith("+");
  if (plus) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (/^1[0125]\d{8}$/.test(d)) d = "0" + d; // "1012345678" without the leading zero
  if (!/^\d+$/.test(d)) return null;
  const intl = plus || input.trim().startsWith("00");
  if (intl && d.startsWith("20")) d = "0" + d.slice(2);
  if (/^01[0125]\d{8}$/.test(d)) return d;
  if (intl && d.length >= 8 && d.length <= 15 && !d.startsWith("0")) return "+" + d;
  return null;
}

/** "01012345678" → "010 1234 5678" (other numbers are shown as stored). */
export function formatPhone(p?: string | null) {
  if (!p) return "";
  return /^01\d{9}$/.test(p) ? `${p.slice(0, 3)} ${p.slice(3, 7)} ${p.slice(7)}` : p;
}

/** tel: / WhatsApp link target in international form. */
export function intlPhone(p: string) {
  return p.startsWith("0") ? `+20${p.slice(1)}` : p;
}
