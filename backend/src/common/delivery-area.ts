/**
 * Hyderabad delivery check. Hyderabad city pincodes run 500001–500100.
 * Add more (e.g. Secunderabad/outskirts like 501218) via EXTRA_PINCODES env.
 */
export function isHyderabadPincode(pincode: string): boolean {
  if (!/^\d{6}$/.test(pincode)) return false;
  const n = Number(pincode);
  if (n >= 500001 && n <= 500100) return true;
  const extra = (process.env.EXTRA_PINCODES || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(pincode);
}
