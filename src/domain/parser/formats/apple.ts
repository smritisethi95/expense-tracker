import { toPaise } from "../../money";
import type { FieldSpan, ParsedTxn, RawEmail } from "../../types";

const months: Record<string, string> = {
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
};
const datePattern = /\b(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (20\d{2})\b/i;
const amountPattern = /(?:₹|INR\s*)(?:\s*\d[\d,]*)(?:\.\d{2})?/g;

function invoiceDate(match: RegExpExecArray): string | null {
  const year = Number(match[3]);
  const month = months[match[2].toLowerCase()];
  const day = Number(match[1]);
  const date = new Date(Date.UTC(year, Number(month) - 1, day));
  if (!month || date.getUTCFullYear() !== year || date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== day) return null;
  // The invoice shows a date without a time; use the start of that day in IST.
  return `${year}-${month}-${String(day).padStart(2, "0")}T00:00:00+05:30`;
}

function span(field: FieldSpan["field"], body: string, start: number, end: number): FieldSpan {
  return { field, start, end, text: body.slice(start, end) };
}

export function parseAppleReceipt(raw: RawEmail): ParsedTxn | null {
  if (raw.from.trim().toLowerCase() !== "no_reply@email.apple.com") return null;
  const body = raw.body;
  const heading = /\bTax Invoice\b/i.exec(body);
  const date = datePattern.exec(body);
  const order = /\bOrder ID:\s*([A-Z0-9-]+)/i.exec(body);
  const billing = /\bBilling and Payment\b/i.exec(body);
  const account = /\bApple Account:\s*[^\r\n]+/i.exec(body);
  if (!heading || !date || !order || !billing || !account ||
      !(heading.index < date.index && date.index < order.index && order.index < account.index && account.index < billing.index)) {
    return null;
  }

  const occurredAt = invoiceDate(date);
  const itemSection = body.slice(account.index + account[0].length, billing.index);
  const item = itemSection.split(/\r?\n/).map((line) => line.trim())
    .find((line) => line && !/^(?:₹|INR\b|SAC:|Renews\b)/i.test(line));
  if (!item || !occurredAt) return null;
  const itemStart = body.indexOf(item, account.index + account[0].length);

  // In a tax invoice, the final amount in the billing section is the charged total.
  const billingEnd = body.indexOf("You can turn off", billing.index);
  const paymentSection = body.slice(billing.index, billingEnd < 0 ? undefined : billingEnd);
  const amounts = [...paymentSection.matchAll(amountPattern)];
  const total = amounts.at(-1);
  if (!total || total.index === undefined) return null;
  const amountPaise = toPaise(total[0].replace(/^₹\s*/, "₹"));
  if (amountPaise === null || amountPaise <= 0) return null;

  const reference = order[1];
  const referenceStart = order.index + order[0].lastIndexOf(reference);
  const amountStart = billing.index + total.index;
  return {
    amountPaise, direction: "DEBIT", type: "OTHER", source: "Apple receipt",
    counterparty: item, occurredAt, reference, formatId: "apple-receipt",
    spans: [
      span("source", body, heading.index, heading.index + heading[0].length),
      span("direction", body, heading.index, heading.index + heading[0].length),
      span("type", body, heading.index, heading.index + heading[0].length),
      span("occurredAt", body, date.index, date.index + date[0].length),
      span("reference", body, referenceStart, referenceStart + reference.length),
      span("counterparty", body, itemStart, itemStart + item.length),
      span("amountPaise", body, amountStart, amountStart + total[0].length),
    ],
  };
}
