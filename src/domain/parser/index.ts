import type { ParsedTxn, RawEmail } from "../types";
import { parseAppleReceipt } from "./formats/apple";
import { parseGanga } from "./formats/ganga";
import { parseKonark } from "./formats/konark";
import { parseSahyadri } from "./formats/sahyadri";

const formats = [parseSahyadri, parseGanga, parseKonark, parseAppleReceipt];
export type BankFormat = "sahyadri" | "ganga" | "konark";
export interface SenderMapping {
  address: string;
  format: BankFormat;
}

const senders: Record<BankFormat, { address: string; parse: (raw: RawEmail) => ParsedTxn | null }> = {
  sahyadri: { address: "alerts@sahyadribank.example.com", parse: parseSahyadri },
  ganga: { address: "alerts@gangabank.example.com", parse: parseGanga },
  konark: { address: "noreply@konarkbank.example.com", parse: parseKonark },
};

export function parseEmail(raw: RawEmail, mappings: readonly SenderMapping[] = []): ParsedTxn | null {
  const sender = raw.from.trim().toLowerCase();
  const mapped = mappings.find(({ address }) => address === sender);
  if (mapped) {
    const selected = senders[mapped.format];
    if (!selected) return null;
    const mappedRaw = {
      ...raw,
      from: selected.address,
      subject: mapped.format === "sahyadri" ? "Sahyadri Bank transaction alert" : raw.subject,
    };
    const direct = selected.parse(mappedRaw);
    if (direct) return direct;
    // Forwarded alerts may have mail headers before the original alert body.
    const lines = raw.body.split(/\r?\n/).map((line) => line.replace(/^\s*>\s?/, ""));
    for (let index = 0; index < lines.length; index++) {
      const body = mapped.format === "sahyadri" ? lines.slice(index).join("\n") : lines[index].trim();
      const transaction = selected.parse({ ...mappedRaw, body });
      if (transaction) return transaction;
    }
    // A stale sender mapping must not block a directly supported receipt format.
    for (const parse of formats) {
      const transaction = parse(raw);
      if (transaction) return transaction;
    }
    return null;
  }
  for (const parse of formats) {
    const transaction = parse(raw);
    if (transaction) return transaction;
  }
  return null;
}
