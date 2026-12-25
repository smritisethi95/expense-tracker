import type { Budget } from "../data/store";
import { categories } from "./categories";
import { monthSummary, type SpendingTxn } from "./insights";

export function budgetProgress(txns: readonly SpendingTxn[], budgets: readonly Budget[], month: string) {
  const { byCategory } = monthSummary(txns, month);
  const limits = new Map(budgets.filter((b) => b.month === month).map((b) => [b.category, b.limitPaise]));
  return categories.map((category) => {
    const limitPaise = limits.get(category) ?? 0;
    const spentPaise = byCategory[category] ?? 0;
    return {
      category, limitPaise, spentPaise,
      percentUsed: limitPaise > 0 ? Math.round(spentPaise * 100 / limitPaise) : 0,
      remainingPaise: limitPaise - spentPaise,
    };
  });
}
