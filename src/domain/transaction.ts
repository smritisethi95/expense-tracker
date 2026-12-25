import type { ParsedTxn } from "./types";
import type { Categorisation } from "./categoriser";

export type Dataset = "demo" | "gmail";

export type Transaction = ParsedTxn & {
  id: string;
  sourceId: string;
  dataset: Dataset;
  category: Categorisation["category"];
  categoryOrigin: Categorisation["origin"] | "manual";
  ruleId?: string;
  explanation: string;
  tags: string[];
};
