import type { ParsedTxn, RawEmail } from "../types";
import { parseGanga } from "./formats/ganga";
import { parseKonark } from "./formats/konark";
import { parseSahyadri } from "./formats/sahyadri";

const formats = [parseSahyadri, parseGanga, parseKonark];

export function parseEmail(raw: RawEmail): ParsedTxn | null {
  for (const parse of formats) {
    const transaction = parse(raw);
    if (transaction) return transaction;
  }
  return null;
}
