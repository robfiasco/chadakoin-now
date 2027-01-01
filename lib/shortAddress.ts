// Pure (no React Native imports) so tests can run it under plain Node.

// Collapsed rows show the street only when the place is in Jamestown, and
// keep the town otherwise: "16 W 3rd St, Jamestown" → "16 W 3rd St",
// "398 E Fairmount Ave, Lakewood, NY" → "398 E Fairmount Ave, Lakewood".
// Display only; the stored address (used for maps) is untouched.
export function shortAddress(address?: string): string {
  if (!address) return '';
  let a = address.trim().replace(/,\s*NY(\s+\d{5})?(?=\s*(\(|$))/i, '');
  if (/^[^,]*\d[^,]*,\s*Jamestown$/i.test(a) || /^[^,]+\s(St|Ave|Rd|Blvd|Dr|Pl|Ln|Way)\.?,\s*Jamestown$/i.test(a)) {
    a = a.replace(/,\s*Jamestown$/i, '');
  }
  return a;
}
