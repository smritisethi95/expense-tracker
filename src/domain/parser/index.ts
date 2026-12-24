import type { ParsedTxn, RawEmail } from "../types";
import { parseSahyadri } from "./formats/sahyadri";

const formats = [parseSahyadri];

export function parseEmail(raw: RawEmail): ParsedTxn | null {
  for (const parse of formats) {
    const transaction = parse(raw);
    if (transaction) return transaction;
  }
  return null;
}
