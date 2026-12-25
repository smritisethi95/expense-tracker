import type { Category } from "../categories";
import type { ParsedTxn } from "../types";
import { findBuiltin, matchesRule, type Rule } from "./rules";

export interface Categorisation {
  category: Category;
  origin: Rule["origin"] | "default";
  ruleId?: string;
  matchedValue?: string;
  explanation: string;
}

export function normalise(counterparty: string): string {
  return counterparty.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

export function explainRule(rule: Rule): Categorisation {
  const label = rule.origin === "user" ? "user" : "built-in";
  return {
    category: rule.category,
    origin: rule.origin,
    ruleId: rule.id,
    matchedValue: rule.value,
    explanation: `Matched ${label} rule "${rule.value}" -> ${rule.category}`,
  };
}

export function categorise(
  txn: Pick<ParsedTxn, "counterparty" | "direction">,
  userRules: readonly Rule[] = [],
): Categorisation {
  const merchant = normalise(txn.counterparty);
  const rule = userRules.find((item) => matchesRule(merchant, item))
    ?? findBuiltin(merchant);
  if (rule) return explainRule(rule);

  const category = txn.direction === "CREDIT" ? "Income" : "Other";
  return {
    category,
    origin: "default",
    explanation: `No rule matched this ${txn.direction.toLowerCase()} -> ${category}`,
  };
}
