export interface RawEmail {
  id: string;
  from: string;
  subject: string;
  body: string;
  receivedAt: string;
}

export type TxnType = "UPI" | "NEFT" | "IMPS" | "CARD" | "OTHER";
export type Direction = "DEBIT" | "CREDIT";

export interface FieldSpan {
  field: Exclude<keyof ParsedTxn, "spans" | "formatId">;
  start: number;
  end: number;
  text: string;
}

export interface ParsedTxn {
  amountPaise: number;
  direction: Direction;
  type: TxnType;
  source: string;
  counterparty: string;
  occurredAt: string;
  reference: string;
  spans: FieldSpan[];
  formatId: string;
}
