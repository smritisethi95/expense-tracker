import { budgetProgress } from "./budgets";
import { istMonth, monthSummary, type SpendingTxn } from "./insights";

const cafe: SpendingTxn = {
  occurredAt: "2026-07-01T00:00:00+05:30", direction: "DEBIT", amountPaise: 25000,
  category: "Food & Dining", counterparty: "Example Cafe",
};
const txns: SpendingTxn[] = [
  { ...cafe, occurredAt: "2026-06-30T23:59:00+05:30", amountPaise: 30000 },
  cafe,
  { ...cafe, amountPaise: 15000 },
  { ...cafe, category: "Books", counterparty: "Example Books", amountPaise: 10000 },
  { ...cafe, direction: "CREDIT", amountPaise: 80000 },
];

test("FR6 sums only debits and compares July with June", () => {
  expect(monthSummary(txns, "2026-07")).toEqual({
    byCategory: { "Food & Dining": 40000, Books: 10000 },
    topMerchants: [
      { merchant: "Example Cafe", amountPaise: 40000 },
      { merchant: "Example Books", amountPaise: 10000 },
    ],
    totalPaise: 50000, previousTotalPaise: 30000, changePaise: 20000,
  });
});

test("FR7 July dining uses 40% of ₹1,000 and leaves ₹600", () => {
  const progress = budgetProgress(txns, [
    { month: "2026-06", category: cafe.category, limitPaise: 50000 },
    { month: "2026-07", category: cafe.category, limitPaise: 100000 },
  ], "2026-07");
  expect(progress.find((row) => row.category === cafe.category)).toEqual({
    category: cafe.category, limitPaise: 100000, spentPaise: 40000, percentUsed: 40, remainingPaise: 60000,
  });
});

test("23:59 IST stays in June and midnight IST starts July even for UTC input", () => {
  expect(monthSummary(txns, "2026-06").totalPaise).toBe(30000);
  expect(istMonth("2026-06-30T18:29:00Z")).toBe("2026-06");
  expect(istMonth("2026-06-30T18:30:00Z")).toBe("2026-07");
});
