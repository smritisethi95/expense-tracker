import AsyncStorage from "@react-native-async-storage/async-storage";
import { asyncStorageStore as store } from "./asyncStorageStore";
import { parseEmail } from "../domain/parser";
import { importEmails } from "../features/importEmails";
import { buildDemoEmails } from "../sources/demo";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

const emails = buildDemoEmails();
beforeEach(async () => {
  await AsyncStorage.clear();
});

test("both months parse across the three banks and two notices are ignored", () => {
  expect(buildDemoEmails()).toEqual(emails);
  const transactions = emails.filter((email) => /demo-2026-/.test(email.id));
  expect(transactions).toHaveLength(30);
  for (const email of transactions) {
    const time = email.body.startsWith("Your Konark") ? "10:15:30" : "10:15:00";
    expect(parseEmail(email)?.occurredAt).toBe(email.receivedAt.slice(0, 11) + time + "+05:30");
  }
  expect(emails.filter((email) => !parseEmail(email)).map((email) => email.id))
    .toEqual(["demo-otp", "demo-statement"]);
});

test("re-import preserves corrections and tags", async () => {
  expect(await importEmails(emails, store, "demo")).toEqual({ inserted: 30, skipped: 0 });
  const [first] = (await store.readSnapshot("demo")).transactions;
  await store.updateTransaction("demo", first.id, { category: "Transfers", tags: ["shared"] });
  expect(await importEmails(emails, store, "demo")).toEqual({ inserted: 0, skipped: 30 });
  expect((await store.readSnapshot("demo")).transactions[0]).toMatchObject({
    id: first.id, category: "Transfers", tags: ["shared"],
  });
});

test("saving a merchant rule corrects older rows and categorises future imports", async () => {
  await importEmails(emails.slice(0, 2), store, "demo");
  const [first, rent] = (await store.readSnapshot("demo")).transactions;
  await store.saveRule("demo", {
    id: "house", match: "merchant", value: rent.counterparty, category: "Bills & Utilities", origin: "user",
  });
  await importEmails(emails, store, "demo");
  const { transactions } = await store.readSnapshot("demo");
  expect(transactions[0]).toEqual(first);
  const matches = transactions.filter((row) => row.counterparty === rent.counterparty);
  expect(matches).toHaveLength(2);
  for (const row of matches) {
    expect(row).toMatchObject({ category: "Bills & Utilities", categoryOrigin: "user", ruleId: "house" });
  }
});

test("reference fallback links a missing ID once and preserves distinct message IDs", async () => {
  const email = emails[0];
  const anonymous = { ...email, id: "", body: email.body.replace("Ref: S", "Ref: S-") };
  const missing = { ...anonymous, body: anonymous.body.split("\nRef:")[0] };
  const batch = [anonymous, email, email, { ...email, id: "different" }, anonymous, missing];
  expect(await importEmails(batch, store, "gmail")).toEqual({ inserted: 2, skipped: 4 });
  const { transactions } = await store.readSnapshot("gmail");
  expect(transactions.map((row) => row.sourceId)).toEqual([email.id, "different"]);
});

test("concurrent writes persist and clearing demo preserves Gmail", async () => {
  const budget = { month: "2026-02", category: "Travel" as const, limitPaise: 50000 };
  await Promise.all([
    importEmails(emails, store, "demo"),
    importEmails(emails, store, "gmail"),
    store.saveBudget("gmail", budget),
    store.saveLastSync("gmail", emails[0].receivedAt),
  ]);
  await store.saveBudget("gmail", { ...budget, limitPaise: 60000 });
  await store.clearDataset("demo");
  expect((await store.readSnapshot("demo")).transactions).toEqual([]);
  const gmail = await store.readSnapshot("gmail");
  expect(gmail.transactions).toHaveLength(30);
  expect(gmail.budgets).toEqual([{ ...budget, limitPaise: 60000 }]);
  expect(gmail.lastSync).toBe(emails[0].receivedAt);
});
