import { toPaise } from "../../money";
import type { Direction, FieldSpan, ParsedTxn, RawEmail, TxnType } from "../../types";

const amountText = String.raw`Rs\.?\s*(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?`;
const dateText = String.raw`\d{2}-[A-Za-z]{3}-\d{2} \d{2}:\d{2}`;
const accountText = String.raw`a/c (?:\*\*|XX)\d{4}`;

const debitLine = new RegExp(
  `^(${amountText}) (debited) from (${accountText}) on (${dateText}) via (UPI|NEFT|IMPS) to (.+)$`,
  "i",
);
const creditLine = new RegExp(
  `^(${amountText}) (credited) to (${accountText}) on (${dateText}) via (UPI|NEFT|IMPS) from (.+)$`,
  "i",
);
const cardLine = new RegExp(
  `^(${amountText}) (spent) on (Card ending \\d{4}) at (.+?) on (${dateText})(?:\\.?\\s+Card Ref No\\s+(\\d+))?\\.?$`,
  "i",
);

const months: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function parseIst(text: string): string | null {
  const parts = /^(\d{2})-([A-Za-z]{3})-(\d{2}) (\d{2}):(\d{2})$/.exec(text);
  if (!parts) return null;

  const [, dayText, monthName, shortYear, hourText, minuteText] = parts;
  const month = months[monthName.toLowerCase()];
  if (!month) return null;

  const year = 2000 + Number(shortYear);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const date = new Date(Date.UTC(year, Number(month) - 1, day, hour, minute));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute
  ) {
    return null;
  }

  return `${year}-${month}-${dayText}T${hourText}:${minuteText}:00+05:30`;
}

function partyAndReference(text: string): { counterparty: string; reference: string } {
  const parts = /^(.*?)(?:\.?\s+(?:(?:UPI|NEFT|IMPS)\s+)?Ref No\s+(\d+))?\.?$/i.exec(text);
  if (!parts) return { counterparty: "", reference: "" };
  return {
    counterparty: parts[1].trim().replace(/\.$/, ""),
    reference: parts[2] ?? "",
  };
}

function makeSpans(
  body: string,
  entries: Array<{ field: FieldSpan["field"]; text: string; from?: number }>,
): FieldSpan[] | null {
  const spans: FieldSpan[] = [];
  for (const { field, text, from = 0 } of entries) {
    if (!text) continue;
    const start = body.indexOf(text, from);
    if (start < 0) return null;
    spans.push({ field, start, end: start + text.length, text });
  }
  return spans.sort((left, right) => left.start - right.start || left.end - right.end);
}

export function parseGanga(raw: RawEmail): ParsedTxn | null {
  if (raw.from.trim().toLowerCase() !== "alerts@gangabank.example.com") return null;

  const body = raw.body.trim();
  const debit = debitLine.exec(body);
  const credit = debit ? null : creditLine.exec(body);
  const card = debit || credit ? null : cardLine.exec(body);
  if (!debit && !credit && !card) return null;

  let amount: string;
  let directionText: string;
  let direction: Direction;
  let typeText: string;
  let type: TxnType;
  let source: string;
  let dateTextValue: string;
  let counterparty: string;
  let reference: string;
  let spans: FieldSpan[] | null;

  if (debit || credit) {
    const match = debit ?? credit!;
    amount = match[1];
    directionText = match[2];
    direction = debit ? "DEBIT" : "CREDIT";
    source = match[3];
    dateTextValue = match[4];
    typeText = match[5];
    type = typeText.toUpperCase() as TxnType;
    const party = partyAndReference(match[6]);
    counterparty = party.counterparty;
    reference = party.reference;
    spans = makeSpans(raw.body, [
      { field: "amountPaise", text: amount },
      { field: "direction", text: directionText },
      { field: "source", text: source },
      { field: "occurredAt", text: dateTextValue },
      { field: "type", text: typeText, from: raw.body.indexOf(dateTextValue) + dateTextValue.length },
      { field: "counterparty", text: counterparty },
      { field: "reference", text: reference },
    ]);
  } else {
    amount = card![1];
    directionText = card![2];
    direction = "DEBIT";
    typeText = card![3].split(" ")[0];
    type = "CARD";
    source = card![3];
    counterparty = card![4].trim().replace(/\.$/, "");
    dateTextValue = card![5];
    reference = card![6] ?? "";
    const typeStart = raw.body.indexOf(typeText, raw.body.indexOf(directionText));
    spans = makeSpans(raw.body, [
      { field: "amountPaise", text: amount },
      { field: "direction", text: directionText },
      { field: "type", text: typeText, from: typeStart },
      { field: "source", text: source, from: typeStart },
      { field: "counterparty", text: counterparty },
      { field: "occurredAt", text: dateTextValue },
      { field: "reference", text: reference },
    ]);
  }

  const amountForConversion = amount.replace(/^Rs\s+/i, "Rs. ");
  const amountPaise = toPaise(amountForConversion);
  const occurredAt = parseIst(dateTextValue);
  if (!counterparty || amountPaise === null || amountPaise === 0 || !occurredAt || !spans) return null;

  return {
    amountPaise,
    direction,
    type,
    source,
    counterparty,
    occurredAt,
    reference,
    spans,
    formatId: "ganga",
  };
}
