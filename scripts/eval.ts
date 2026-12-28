// tsx runs this TypeScript evaluation script directly from npm.
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { categorise } from "../src/domain/categoriser";
import { parseEmail } from "../src/domain/parser";
import type { ParsedTxn, RawEmail } from "../src/domain/types";

type Expected = Omit<ParsedTxn, "spans">;
interface Case { email: RawEmail; expected: Expected | null; expectedCategory: string | null }
interface Score { name: string; numerator: number; denominator: number; threshold?: number; failures: string[] }

async function json<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

async function casesIn(folder: string): Promise<Case[]> {
  const files = await readdir(folder, { withFileTypes: true });
  const cases: Case[] = [];
  for (const file of files) {
    if (file.isDirectory()) cases.push(...await casesIn(join(folder, file.name)));
    else if (file.name.endsWith(".json")) cases.push(await json<Case>(join(folder, file.name)));
  }
  return cases;
}

async function evaluate(name: string, cases: Case[]): Promise<{ lines: string[]; failed: boolean }> {
  const labels = new Map<string, string>();
  if (name === "Development") {
    const data = await json<Record<string, string>>("fixtures/categories.json");
    for (const [id, category] of Object.entries(data)) labels.set(id, category);
  }
  const predictions = cases.map((item) => {
    const txn = parseEmail(item.email);
    const expectedCategory = labels.get(item.email.id) ?? item.expectedCategory;
    return { ...item, txn, expectedCategory };
  });
  const genuine = predictions.filter((row) => row.expected !== null);
  const predicted = predictions.filter((row) => row.txn !== null);
  const truePositive = predictions.filter((row) => row.expected !== null && row.txn !== null);
  const scores: Score[] = [
    { name: "Transaction precision", numerator: truePositive.length, denominator: predicted.length,
      failures: predicted.filter((r) => !r.expected).map((r) => r.email.id) },
    { name: "Transaction recall", numerator: truePositive.length, denominator: genuine.length,
      failures: genuine.filter((r) => !r.txn).map((r) => r.email.id) },
  ];
  const fields: Array<[string, keyof Expected, number | undefined]> = [
    ["Amount in integer paise", "amountPaise", 100], ["Direction", "direction", 100],
    ["Payment type", "type", 95], ["Reference number", "reference", 90],
    ["Bank", "formatId", undefined], ["Masked account or card", "source", undefined],
    ["Counterparty or UPI ID", "counterparty", undefined], ["IST timestamp", "occurredAt", undefined],
  ];
  for (const [label, field, threshold] of fields) {
    const failures = genuine.filter((row) => !row.txn || row.txn[field] !== row.expected?.[field]);
    scores.push({ name: label, numerator: genuine.length - failures.length, denominator: genuine.length,
      threshold, failures: failures.map((row) => row.email.id) });
  }
  const categoryFailures = genuine.filter((row) => !row.txn || categorise(row.txn).category !== row.expectedCategory);
  scores.push({ name: "Category accuracy", numerator: genuine.length - categoryFailures.length,
    denominator: genuine.length, threshold: 85, failures: categoryFailures.map((row) => row.email.id) });
  const lines = [
    `## ${name}`,
    `Cases: ${cases.length}, transactions: ${genuine.length}, non-transactions: ${cases.length - genuine.length}`,
    "", "| Metric | Numerator / denominator | Score | Threshold | Result |", "|---|---:|---:|---:|---|",
  ];
  let failed = false;
  for (const score of scores) {
    const percent = score.denominator ? score.numerator * 100 / score.denominator : null;
    const result = percent === null ? "REVIEW (N/A)" : score.threshold === undefined ? "REPORT" : percent >= score.threshold ? "PASS" : "FAIL";
    if (result === "FAIL" || percent === null) failed = true;
    lines.push(`| ${score.name} | ${score.numerator}/${score.denominator} | ${percent === null ? "N/A" : percent.toFixed(2) + "%"} | ${score.threshold === undefined ? "—" : score.threshold + "%"} | ${result} |`);
    lines.push(`  Failing case IDs: ${score.failures.length ? score.failures.join(", ") : "none"}`);
  }
  return { lines, failed };
}

async function main() {
  const development = await casesIn("fixtures/emails");
  const holdout = await casesIn("evals/holdout");
  const devResult = await evaluate("Development", development);
  const holdoutResult = await evaluate("Holdout", holdout);
  const report = ["# Parser and categoriser evaluation", "", ...devResult.lines, "", ...holdoutResult.lines, ""].join("\n");
  await mkdir("evals/results", { recursive: true });
  await writeFile("evals/results/latest.md", report);
  console.log(report);
  if (devResult.failed || holdoutResult.failed) process.exitCode = 1;
}

void main();
