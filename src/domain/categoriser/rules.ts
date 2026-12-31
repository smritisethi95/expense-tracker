import type { Category } from "../categories";

export interface Rule {
  id: string;
  match: "merchant" | "upi";
  value: string;
  category: Category;
  origin: "builtin" | "user";
}

function builtin(value: string, category: Category): Rule {
  const match = value.includes("@") ? "upi" : "merchant";
  return { id: `builtin-${value.replaceAll(" ", "-")}`, match, value, category, origin: "builtin" };
}

const exactRules = [
  builtin("example cafe", "Food & Dining"),
  builtin("cloudchai@example.com", "Food & Dining"),
  builtin("swiggy.demo@okexample", "Food & Dining"),
  builtin("paper kite demo", "Shopping"),
  builtin("blue mango supplies", "Shopping"),
  builtin("arjun.demo@pay.example.com", "Transfers"),
  builtin("rina.demo@example.com", "Transfers"),
  builtin("dev demo", "Transfers"),
  builtin("nimbus demo works", "Income"),
  builtin("acme demo pvt ltd", "Income"),
  // FR5 requires Example Books to start in Other.
  builtin("books", "Books"),
];

const keywords = [
  builtin("chai", "Food & Dining"),
  builtin("cafe", "Food & Dining"),
  builtin("restaurant", "Food & Dining"),
  builtin("meal", "Food & Dining"),
  builtin("meals", "Food & Dining"),
  builtin("tiffin", "Food & Dining"),
  builtin("idli", "Food & Dining"),
  builtin("dosa", "Food & Dining"),
  builtin("kitchen", "Food & Dining"),
  builtin("dhaba", "Food & Dining"),
  builtin("market", "Groceries"),
  builtin("grocery", "Groceries"),
  builtin("mart", "Groceries"),
  builtin("store", "Shopping"),
  builtin("supplies", "Shopping"),
  builtin("traders", "Shopping"),
  builtin("mall", "Shopping"),
  builtin("metro", "Travel"),
  builtin("taxi", "Travel"),
  builtin("train", "Travel"),
  builtin("bus", "Travel"),
  builtin("airline", "Travel"),
  builtin("hotel", "Travel"),
  builtin("electricity", "Bills & Utilities"),
  builtin("broadband", "Bills & Utilities"),
  builtin("water", "Bills & Utilities"),
  builtin("gas", "Bills & Utilities"),
  builtin("rent", "Rent"),
  builtin("salary", "Income"),
  builtin("cinema", "Entertainment"),
  builtin("movie", "Entertainment"),
  builtin("streaming", "Entertainment"),
  builtin("youtube", "Entertainment"),
  builtin("pharmacy", "Health"),
  builtin("clinic", "Health"),
  builtin("hospital", "Health"),
  builtin("bookstore", "Books"),
  builtin("bookshop", "Books"),
];

export const builtinRules: readonly Rule[] = [...exactRules, ...keywords];

export function matchesRule(merchant: string, rule: Rule): boolean {
  if (!rule.value) return false;
  if (rule.match === "upi") return merchant.includes("@") && merchant === rule.value;
  return merchant === rule.value;
}

export function findBuiltin(merchant: string): Rule | undefined {
  const exact = exactRules.find((rule) => matchesRule(merchant, rule));
  if (exact) return exact;
  const [localPart] = merchant.split("@");
  const words = localPart.split(/[^\p{L}\p{N}]+/u);
  return keywords.find((rule) => words.includes(rule.value));
}
