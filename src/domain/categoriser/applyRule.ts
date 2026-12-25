import type { ParsedTxn } from "../types";
import { explainRule, normalise } from "./index";
import { matchesRule, type Rule } from "./rules";

export function applyMerchantRule<T extends Pick<ParsedTxn, "counterparty">>(
  txns: readonly T[],
  rule: Rule,
) {
  const result = explainRule(rule);
  return txns.map((txn) =>
    matchesRule(normalise(txn.counterparty), rule) ? { ...txn, ...result } : txn,
  );
}
