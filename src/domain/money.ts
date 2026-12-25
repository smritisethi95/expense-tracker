// Accept ungrouped amounts and both Indian and international digit grouping.
const rupees = /^(?:Rs\.|INR|₹)\s*(\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.(\d{1,2}))?$/i;

export function toPaise(input: string): number | null {
  const match = rupees.exec(input.trim());
  if (!match) return null;

  const whole = match[1].replace(/,/g, "");
  const fraction = (match[2] ?? "").padEnd(2, "0");
  const paise = Number(whole + fraction);
  return Number.isSafeInteger(paise) ? paise : null;
}
const indianGrouping = new Intl.NumberFormat("en-IN");

export function formatRupees(paise: number): string {
  if (!Number.isSafeInteger(paise)) throw new RangeError("Expected integer paise");
  const digits = String(Math.abs(paise)).padStart(3, "0");
  const whole = digits.slice(0, -2);
  return `${paise < 0 ? "-" : ""}₹${indianGrouping.format(Number(whole))}.${digits.slice(-2)}`;
}

