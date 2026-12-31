/// <reference types="node" />

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import type { ParsedTxn, RawEmail } from "../types";
import { parseEmail } from "./index";

interface Fixture {
  email: RawEmail;
  expected: Omit<ParsedTxn, "spans"> | null;
}

const emailsFolder = join(__dirname, "../../../fixtures/emails");
const fixtures: Fixture[] = readdirSync(emailsFolder, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) => {
    const folder = join(emailsFolder, entry.name);
    return readdirSync(folder)
      .filter((file) => file.endsWith(".json"))
      .map((file) => JSON.parse(readFileSync(join(folder, file), "utf8")) as Fixture);
  });

test.each(fixtures)("$email.id", ({ email, expected }) => {
  const result = parseEmail(email);
  if (!expected || !result) {
    expect(result).toEqual(expected);
    return;
  }

  const { spans, ...fields } = result;
  expect(fields).toEqual(expected);
  for (const { field, start, end, text } of spans) {
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    expect(end).toBeLessThanOrEqual(email.body.length);
    expect(text).toBe(email.body.slice(start, end));
    expect(fields[field]).toBeTruthy();
  }

  for (const [field, value] of Object.entries(fields)) {
    if (value && field !== "formatId") {
      expect(spans).toContainEqual(expect.objectContaining({ field }));
    }
  }
});

const debit = fixtures.find(({ email }) => email.id === "sahyadri-upi-debit")!.email;

test("ignores a matching body from another sender", () => {
  expect(parseEmail({ ...debit, from: "offers@example.com" })).toBeNull();
});

test("a stale bank mapping does not hide an Apple tax invoice", () => {
  const apple = fixtures.find(({ email }) => email.id === "apple-video-invoice")!.email;
  expect(parseEmail(apple, [{ address: apple.from, format: "sahyadri" }])?.formatId).toBe("apple-receipt");
});

test.each(["31/02/2026 23:59 IST", "2026-02-28 24:00 IST", "2026-02-28 12:00 UTC"])(
  "rejects invalid transaction time %s",
  (date) => {
    const body = debit.body.replace("28/02/2026 23:59 IST", date);
    expect(parseEmail({ ...debit, body })).toBeNull();
  },
);
