import { categorise, normalise } from "./index";
import { applyMerchantRule } from "./applyRule";
import type { Rule } from "./rules";

const debit = (counterparty: string) => ({ counterparty, direction: "DEBIT" as const });
const books: Rule = {
  id: "reading",
  match: "merchant",
  value: "example books",
  category: "Books",
  origin: "user",
};

test("FR4 explains the rule that categorised Example Cafe", () => {
  expect(categorise(debit(" Example   CAFE "))).toEqual({
    category: "Food & Dining",
    origin: "builtin",
    ruleId: "builtin-example-cafe",
    matchedValue: "example cafe",
    explanation: 'Matched built-in rule "example cafe" -> Food & Dining',
  });
});

test("FR5 applies a saved correction to older and future matches and preserves tags", () => {
  const first = debit("Example Books");
  const initial = categorise(first);
  expect(initial).toMatchObject({ category: "Other", origin: "default" });
  const older = { ...first, ...initial, tags: [] };
  const edited = { ...older, counterparty: "EXAMPLE  Books", tags: ["reading", "gift"] };
  const other = { ...older, counterparty: "Example Books Annex" };
  const updated = applyMerchantRule([older, edited, other], books);
  const future = categorise(first, [books]);
  expect(future).toMatchObject({ category: "Books", origin: "user", ruleId: "reading" });
  expect(updated[0]).toMatchObject(future);
  expect(updated[1]).toMatchObject({ ...future, tags: ["reading", "gift"] });
  expect(updated[2]).toBe(other);
  expect(older.category).toBe("Other");
});

test("a saved merchant rule overrides the built-in market keyword", () => {
  const txn = debit("🛒 Mango Moon Market");
  expect(categorise(txn).category).toBe("Groceries");
  const rule = { ...books, value: normalise(txn.counterparty) };
  expect(categorise(txn, [rule])).toMatchObject({ category: "Books", origin: "user" });
});

test("UPI overrides match the full address and take precedence over built-ins", () => {
  const rule: Rule = { ...books, match: "upi", value: "cloudchai@example.com" };
  expect(categorise(debit(" CLOUDCHAI@example.com "), [rule]).origin).toBe("user");
  expect(categorise(debit("cloudchai@example.com.extra"), [rule]).category).toBe("Other");
});

test.each([
  ["New Dosa Tiffin", "Food & Dining", "tiffin"],
  ["Kaveri idli@example.com", "Food & Dining", "idli"],
  ["Orchid Traders", "Shopping", "traders"],
  ["YouTube", "Entertainment", "youtube"],
])("keyword %s is matched as a whole word", (merchant, category, keyword) => {
  expect(categorise(debit(merchant))).toMatchObject({
    category, matchedValue: keyword, origin: "builtin",
  });
});

test("keyword rules do not match inside a larger word", () => {
  expect(categorise(debit("Storey House"))).toMatchObject({ category: "Other", origin: "default" });
});

test("user keyword matches win over built-in keyword matches", () => {
  const rule: Rule = { ...books, value: "new tiffin cafe", category: "Groceries" };
  expect(categorise(debit("New Tiffin Cafe"), [rule])).toMatchObject({
    category: "Groceries", origin: "user", matchedValue: "new tiffin cafe",
  });
});

test("defaults depend on direction only when no rule matches", () => {
  expect(categorise(debit("Unknown")).category).toBe("Other");
  expect(categorise({ direction: "CREDIT", counterparty: "" })).toMatchObject({
    category: "Income", origin: "default",
  });
  expect(categorise({ direction: "CREDIT", counterparty: "Chai House" })).toMatchObject({
    category: "Food & Dining", matchedValue: "chai",
  });
});

test("normalisation collapses whitespace and preserves UPI punctuation", () => {
  expect(normalise("  Moon\t  Market\n")).toBe("moon market");
  expect(normalise(" Rina.Demo@Example.COM ")).toBe("rina.demo@example.com");
});
