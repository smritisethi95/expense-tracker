import { toPaise } from "../../money";
import type { Direction, FieldSpan, ParsedTxn, RawEmail, TxnType } from "../../types";

const amountText = String.raw`INR\s*(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?`;
const dateText = String.raw`\d{2} [A-Za-z]{3} \d{4} at \d{2}:\d{2}:\d{2}`;
const accountText = String.raw`account XX\d{4}`;
const dearPrefix = String.raw`(?:Dear Customer,\s*)?`;

const creditLine = new RegExp(
  `^${dearPrefix}(${amountText}) has been (credited) to your (${accountText}) by (NEFT|IMPS|UPI) from (.+?) on (${dateText})(?:\\.\\s*Ref:\\s*([A-Z0-9-]+))?\\.?$`,
  "i",
);
const debitLine = new RegExp(
  `^${dearPrefix}(${amountText}) has been (debited) from your (${accountText}) by (IMPS|UPI|NEFT) to (.+?) on (${dateText})(?:\\.\\s*Ref:\\s*([A-Z0-9-]+))?\\.?$`,
  "i",
);
const cardLine = new RegExp(
  `^Your Konark (Credit Card XX\\d{4}) was (used) for (${amountText}) at (.+?) on (${dateText})(?:\\.\\s*Ref:\\s*([A-Z0-9-]+))?\\.?$`,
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
  const parts = /^(\d{2}) ([A-Za-z]{3}) (\d{4}) at (\d{2}):(\d{2}):(\d{2})$/.exec(text);
  if (!parts) return null;

  const [, dayText, monthName, yearText, hourText, minuteText, secondText] = parts;
  const month = months[monthName.toLowerCase()];
  if (!month) return null;

  const year = Number(yearText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const date = new Date(Date.UTC(year, Number(month) - 1, day, hour, minute, second));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute ||
    date.getUTCSeconds() !== second
  ) {
    return null;
  }

  return `${year}-${month}-${dayText}T${hourText}:${minuteText}:${secondText}+05:30`;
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

function makeTransfer(
  raw: RawEmail,
  match: RegExpExecArray,
  direction: Direction,
): ParsedTxn | null {
  const [, amount, directionText, source, typeText, counterparty, dateTextValue, reference = ""] = match;
  const amountPaise = toPaise(amount);
  const occurredAt = parseIst(dateTextValue);
  const sourceStart = raw.body.indexOf(source);
  const typeStart = raw.body.indexOf(typeText, sourceStart + source.length);
  const counterpartyStart = raw.body.indexOf(counterparty, typeStart + typeText.length);
  const dateStart = raw.body.indexOf(dateTextValue, counterpartyStart + counterparty.length);
  const referenceStart = reference ? raw.body.indexOf(reference, dateStart + dateTextValue.length) : 0;
  const spans = makeSpans(raw.body, [
    { field: "amountPaise", text: amount },
    { field: "direction", text: directionText },
    { field: "source", text: source },
    { field: "type", text: typeText, from: typeStart },
    { field: "counterparty", text: counterparty, from: counterpartyStart },
    { field: "occurredAt", text: dateTextValue, from: dateStart },
    { field: "reference", text: reference, from: referenceStart },
  ]);

  if (!counterparty || amountPaise === null || amountPaise === 0 || !occurredAt || !spans) return null;
  return {
    amountPaise,
    direction,
    type: typeText.toUpperCase() as TxnType,
    source,
    counterparty,
    occurredAt,
    reference,
    spans,
    formatId: "konark",
  };
}

export function parseKonark(raw: RawEmail): ParsedTxn | null {
  if (raw.from.trim().toLowerCase() !== "noreply@konarkbank.example.com") return null;

  const body = raw.body.trim();
  const credit = creditLine.exec(body);
  if (credit) return makeTransfer(raw, credit, "CREDIT");

  const debit = debitLine.exec(body);
  if (debit) return makeTransfer(raw, debit, "DEBIT");

  const card = cardLine.exec(body);
  if (!card) return null;

  const [, source, directionText, amount, counterparty, dateTextValue, reference = ""] = card;
  const amountPaise = toPaise(amount);
  const occurredAt = parseIst(dateTextValue);
  const sourceStart = raw.body.indexOf(source);
  const typeText = source.split(" XX")[0];
  const counterpartyStart = raw.body.indexOf(counterparty, sourceStart + source.length);
  const dateStart = raw.body.indexOf(dateTextValue, counterpartyStart + counterparty.length);
  const referenceStart = reference ? raw.body.indexOf(reference, dateStart + dateTextValue.length) : 0;
  const spans = makeSpans(raw.body, [
    { field: "type", text: typeText, from: sourceStart },
    { field: "source", text: source, from: sourceStart },
    { field: "direction", text: directionText, from: sourceStart + source.length },
    { field: "amountPaise", text: amount, from: sourceStart + source.length },
    { field: "counterparty", text: counterparty, from: counterpartyStart },
    { field: "occurredAt", text: dateTextValue, from: dateStart },
    { field: "reference", text: reference, from: referenceStart },
  ]);

  if (!counterparty || amountPaise === null || amountPaise === 0 || !occurredAt || !spans) return null;
  return {
    amountPaise,
    direction: "DEBIT",
    type: "CARD",
    source,
    counterparty,
    occurredAt,
    reference,
    spans,
    formatId: "konark",
  };
}
