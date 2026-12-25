import type { ParsedTxn, RawEmail } from "../types";
import { parseGanga } from "./formats/ganga";
import { parseSahyadri } from "./formats/sahyadri";

const formats = [parseSahyadri, parseGanga];

export function parseEmail(raw: RawEmail): ParsedTxn | null {
  for (const parse of formats) {
    const transaction = parse(raw);
    if (transaction) return transaction;
  }
  return null;
}
