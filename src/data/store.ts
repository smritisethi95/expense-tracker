import type { Category } from "../domain/categories";
import type { Rule } from "../domain/categoriser/rules";
import type { Dataset, Transaction } from "../domain/transaction";

export function normaliseReference(reference: string): string {
  return reference.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export interface Budget {
  month: string;
  category: Category;
  limitPaise: number;
}

export interface Snapshot {
  version: 1;
  transactions: Transaction[];
  rules: Rule[];
  budgets: Budget[];
  tags: string[];
  lastSync: string | null;
}

export interface TransactionStore {
  readSnapshot(dataset: Dataset): Promise<Snapshot>;
  importBatch(dataset: Dataset, transactions: readonly Transaction[]): Promise<{
    inserted: number;
    skipped: number;
  }>;
  updateTransaction(dataset: Dataset, id: string, edits: Partial<Pick<Transaction, "category" | "tags">>): Promise<void>;
  saveRule(dataset: Dataset, rule: Rule): Promise<void>;
  saveBudget(dataset: Dataset, budget: Budget): Promise<void>;
  saveLastSync(dataset: Dataset, timestamp: string): Promise<void>;
  clearDataset(dataset: Dataset): Promise<void>;
}
