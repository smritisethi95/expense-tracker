import { normaliseReference, type TransactionStore } from "../data/store";
import { categorise } from "../domain/categoriser";
import { parseEmail } from "../domain/parser";
import type { SenderMapping } from "../domain/parser";
import type { Dataset, Transaction } from "../domain/transaction";
import type { RawEmail } from "../domain/types";

export async function importEmails(
  emails: readonly RawEmail[],
  store: TransactionStore,
  dataset: Dataset,
  mappings: readonly SenderMapping[] = [],
) {
  const { rules } = await store.readSnapshot(dataset);
  const transactions: Transaction[] = [];
  for (const email of emails) {
    const parsed = parseEmail(email, mappings);
    if (!parsed) continue;

    const { category, origin, ruleId, explanation } = categorise(parsed, rules);
    const sourceId = email.id.trim();
    transactions.push({
      ...parsed,
      id: sourceId ? `${dataset}:id:${sourceId}` : `${dataset}:ref:${normaliseReference(parsed.reference)}`,
      sourceId,
      dataset,
      category,
      categoryOrigin: origin,
      ruleId,
      explanation,
      tags: [],
    });
  }
  return store.importBatch(dataset, transactions);
}
