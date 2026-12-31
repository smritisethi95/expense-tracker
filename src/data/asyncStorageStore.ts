import AsyncStorage from "@react-native-async-storage/async-storage";
import { explainRule, normalise } from "../domain/categoriser";
import { matchesRule } from "../domain/categoriser/rules";
import type { Dataset, Transaction } from "../domain/transaction";
import { normaliseReference, type Snapshot, type TransactionStore } from "./store";

const key = (dataset: Dataset) => `paisalens:transactions:${dataset}`;

async function load(dataset: Dataset): Promise<Snapshot> {
  const json = await AsyncStorage.getItem(key(dataset));
  if (json === null) {
    return { version: 1, transactions: [], rules: [], budgets: [], tags: [], lastSync: null, senderMappings: [] };
  }
  const snapshot: Snapshot = JSON.parse(json);
  if (snapshot.version !== 1) throw new Error("Unsupported transaction snapshot version");
  return { ...snapshot, senderMappings: snapshot.senderMappings ?? [] };
}

// Share the queue across store instances and let the next write retry after a failure.
let tail = Promise.resolve();
function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = tail.then(operation);
  tail = result.then(() => undefined, () => undefined);
  return result;
}

function mutate<T>(dataset: Dataset, change: (snapshot: Snapshot) => T): Promise<T> {
  return enqueue(async () => {
    const snapshot = await load(dataset);
    const result = change(snapshot);
    await AsyncStorage.setItem(key(dataset), JSON.stringify(snapshot));
    return result;
  });
}

function insertRows(snapshot: Snapshot, dataset: Dataset, rows: readonly Transaction[]) {
  const ids = new Set<string>();
  const references = new Set<string>();
  const unlinked = new Map<string, Transaction>();
  function index(row: Transaction) {
    const ref = normaliseReference(row.reference);
    if (row.sourceId) ids.add(row.sourceId);
    if (ref) references.add(ref);
    if (ref && !row.sourceId) unlinked.set(ref, row);
  }
  snapshot.transactions.forEach(index);

  let inserted = 0;
  for (const row of rows) {
    if (row.dataset !== dataset) throw new Error("Transaction belongs to another dataset");
    const sourceId = row.sourceId.trim();
    const ref = normaliseReference(row.reference);
    if (sourceId) {
      if (ids.has(sourceId)) continue;
      const previous = unlinked.get(ref);
      if (previous) {
        // Keep the local ID and edits when a reference-only record gains a message ID.
        previous.sourceId = sourceId;
        unlinked.delete(ref);
        ids.add(sourceId);
        continue;
      }
    } else if (!ref || references.has(ref)) {
      continue;
    }

    const transaction = { ...row, sourceId };
    snapshot.transactions.push(transaction);
    index(transaction);
    inserted++;
  }
  return { inserted, skipped: rows.length - inserted };
}

export const asyncStorageStore: TransactionStore = {
  async readSnapshot(dataset) {
    await tail;
    return load(dataset);
  },

  importBatch(dataset, rows) {
    return mutate(dataset, (snapshot) => insertRows(snapshot, dataset, rows));
  },

  updateTransaction(dataset, id, edits) {
    return mutate(dataset, (snapshot) => {
      const txn = snapshot.transactions.find((row) => row.id === id);
      if (!txn) throw new Error("Unknown transaction");
      if (edits.category !== undefined) {
        txn.category = edits.category;
        txn.categoryOrigin = "manual";
        delete txn.ruleId;
        txn.explanation = `Manually assigned to ${txn.category}`;
      }
      if (edits.tags) {
        txn.tags = [...new Set(edits.tags)];
        snapshot.tags = [...new Set([...snapshot.tags, ...txn.tags])];
      }
    });
  },

  saveRule(dataset, rule) {
    return mutate(dataset, (snapshot) => {
      const saved = { ...rule, value: normalise(rule.value) };
      if (saved.origin !== "user" || !saved.value) throw new Error("Invalid user rule");
      snapshot.rules = [saved, ...snapshot.rules.filter((item) =>
        item.id !== saved.id && (item.match !== saved.match || item.value !== saved.value)
      )];
      const { category, origin, ruleId, explanation } = explainRule(saved);
      for (const txn of snapshot.transactions) {
        if (matchesRule(normalise(txn.counterparty), saved)) {
          Object.assign(txn, { category, categoryOrigin: origin, ruleId, explanation });
        }
      }
    });
  },

  saveBudget(dataset, budget) {
    return mutate(dataset, (snapshot) => {
      snapshot.budgets = snapshot.budgets.filter((item) =>
        item.month !== budget.month || item.category !== budget.category
      );
      snapshot.budgets.push(budget);
    });
  },

  saveLastSync(dataset, timestamp) {
    return mutate(dataset, (snapshot) => {
      snapshot.lastSync = timestamp;
    });
  },

  saveSenderMapping(dataset, mapping) {
    return mutate(dataset, (snapshot) => {
      const address = mapping.address.trim().toLowerCase();
      if (dataset !== "gmail" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ||
          !["sahyadri", "ganga", "konark"].includes(mapping.format)) {
        throw new Error("Invalid sender mapping");
      }
      const previous = snapshot.senderMappings.find((item) => item.address === address);
      snapshot.senderMappings = [
        ...snapshot.senderMappings.filter((item) => item.address !== address),
        { address, format: mapping.format },
      ];
      // Revisit earlier Gmail messages that were skipped before this mapping existed.
      if (previous?.format !== mapping.format) snapshot.lastSync = null;
    });
  },

  removeSenderMapping(dataset, address) {
    return mutate(dataset, (snapshot) => {
      if (dataset !== "gmail") throw new Error("Sender mappings belong to Gmail");
      snapshot.senderMappings = snapshot.senderMappings.filter((item) => item.address !== address.trim().toLowerCase());
    });
  },

  clearDataset(dataset) {
    return enqueue(() => AsyncStorage.removeItem(key(dataset)));
  },
};
