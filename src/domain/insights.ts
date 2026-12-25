import type { Transaction } from "./transaction";

export type SpendingTxn = Pick<Transaction,
  "occurredAt" | "direction" | "amountPaise" | "category" | "counterparty"
>;

const ist = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", timeZone: "Asia/Kolkata",
});

export function istMonth(iso: string): string {
  const parts = ist.formatToParts(new Date(iso));
  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  return `${year}-${month}`;
}

export function shiftMonth(month: string, offset: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
}

export function monthSummary(txns: readonly SpendingTxn[], month: string) {
  const previousMonth = shiftMonth(month, -1);
  const byCategory: Partial<Record<Transaction["category"], number>> = {};
  const merchants = new Map<string, number>();
  let totalPaise = 0;
  let previousTotalPaise = 0;

  for (const txn of txns) {
    if (txn.direction !== "DEBIT") continue;
    const period = istMonth(txn.occurredAt);
    if (period === previousMonth) previousTotalPaise += txn.amountPaise;
    if (period !== month) continue;

    totalPaise += txn.amountPaise;
    byCategory[txn.category] = (byCategory[txn.category] ?? 0) + txn.amountPaise;
    const merchant = txn.counterparty.trim();
    if (merchant) merchants.set(merchant, (merchants.get(merchant) ?? 0) + txn.amountPaise);
  }

  const topMerchants = Array.from(merchants, ([merchant, amountPaise]) => ({ merchant, amountPaise }))
    .sort((a, b) => b.amountPaise - a.amountPaise || a.merchant.localeCompare(b.merchant))
    .slice(0, 5);
  return { byCategory, topMerchants, totalPaise, previousTotalPaise, changePaise: totalPaise - previousTotalPaise };
}
