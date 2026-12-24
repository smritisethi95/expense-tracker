import { toPaise } from "../../money";
import type { Direction, FieldSpan, ParsedTxn, RawEmail, TxnType } from "../../types";

const sourceLine = /^(Sahyadri Bank (?:A\/c|Card) XX\d{4})$/;
const transactionLine = /^(UPI|NEFT|IMPS|CARD|OTHER) (DEBIT|CREDIT): (.+)$/;
const dayFirst = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}) IST$/;
const yearFirst = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) IST$/;

function parseIst(text: string): string | null {
  const local = text.replace(dayFirst, "$3-$2-$1 $4 IST");
  const parts = yearFirst.exec(local);
  if (!parts) return null;

  const wallTime = parts[1] + "T" + parts[2] + ":00";
  // Round-trip the clock fields in UTC to reject rolled dates like 31 February.
  const date = new Date(wallTime + "Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 19) !== wallTime) {
    return null;
  }
  return wallTime + "+05:30";
}

export function parseSahyadri(raw: RawEmail): ParsedTxn | null {
  if (raw.from.trim().toLowerCase() !== "alerts@sahyadribank.example.com" ||
      raw.subject !== "Sahyadri Bank transaction alert") {
    return null;
  }

  const lines = raw.body.trim().split(/\r?\n/);
  const source = sourceLine.exec(lines[0])?.[1];
  const transaction = transactionLine.exec(lines[1]);
  const date = /^On: (.+)$/.exec(lines[2])?.[1];
  if (!source || !transaction || !date) return null;

  const [, type, direction, amount] = transaction;
  const amountPaise = toPaise(amount);
  const occurredAt = parseIst(date);
  if (amountPaise === null || amountPaise === 0 || !occurredAt) return null;

  const partyLabel = direction === "DEBIT" ? "To: " : "From: ";
  const counterparty = lines[3]?.startsWith(partyLabel)
    ? lines[3].slice(partyLabel.length).trim()
    : "";
  const referenceLine = lines[counterparty ? 4 : 3];
  const reference = /^Ref: ([\w-]+)$/.exec(referenceLine)?.[1] ?? "";

  const spans: FieldSpan[] = [];
  let cursor = 0;
  function capture(field: FieldSpan["field"], text: string) {
    if (!text) return;
    const start = raw.body.indexOf(text, cursor);
    cursor = start + text.length;
    spans.push({ field, start, end: cursor, text });
  }

  capture("source", source);
  capture("type", type);
  capture("direction", direction);
  capture("amountPaise", amount);
  capture("occurredAt", date);
  capture("counterparty", counterparty);
  capture("reference", reference);

  return {
    amountPaise,
    direction: direction as Direction,
    type: type as TxnType,
    source,
    counterparty,
    occurredAt,
    reference,
    spans,
    formatId: "sahyadri",
  };
}
