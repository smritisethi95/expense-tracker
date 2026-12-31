import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { asyncStorageStore as store } from "../data/asyncStorageStore";
import type { Budget, Snapshot } from "../data/store";
import { normalise } from "../domain/categoriser";
import type { Dataset, Transaction } from "../domain/transaction";
import { buildDemoEmails } from "../sources/demo";
import { importEmails } from "./importEmails";

interface StoreState {
  snapshot: Snapshot | null;
  dataset: Dataset;
  counts: Record<Dataset, number>;
  setDataset: (dataset: Dataset) => void;
  refresh: () => Promise<void>;
  busy: boolean;
  error: string;
  loadDemo: () => Promise<void>;
  saveBudget: (budget: Budget) => Promise<boolean>;
  clearAll: () => Promise<boolean>;
  save: (txn: Transaction, category: Transaction["category"], tags: string[], apply: boolean) => Promise<boolean>;
}

const StoreContext = createContext<StoreState | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [snapshots, setSnapshots] = useState<Record<Dataset, Snapshot | null>>({ demo: null, gmail: null });
  const [dataset, setDataset] = useState<Dataset>("demo");
  const snapshot = snapshots[dataset];
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([store.readSnapshot("demo"), store.readSnapshot("gmail")]).then(
      ([demo, gmail]) => {
        if (!active) return;
        setSnapshots({ demo, gmail });
        if (gmail.transactions.length) setDataset("gmail");
      },
      () => { if (active) setError("Could not open your transactions."); },
    ).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function refresh() {
    const [demo, gmail] = await Promise.all([store.readSnapshot("demo"), store.readSnapshot("gmail")]);
    setSnapshots({ demo, gmail });
  }

  async function change(write: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await write();
      await refresh();
      return true;
    } catch {
      setError("Could not finish saving. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function loadDemo() {
    if (await change(() => importEmails(buildDemoEmails(), store, "demo"))) setDataset("demo");
  }

  function save(txn: Transaction, category: Transaction["category"], tags: string[], apply: boolean) {
    return change(async () => {
      const value = normalise(txn.counterparty);
      if (apply && value) {
        const match = value.includes("@") ? "upi" : "merchant";
        await store.saveRule(txn.dataset, {
          id: `user:${match}:${value}`, match, value, category, origin: "user",
        });
      }
      const manual = !apply && category !== txn.category;
      await store.updateTransaction(txn.dataset, txn.id, manual ? { category, tags } : { tags });
    });
  }

  return (
    <StoreContext.Provider value={{
      snapshot, dataset, counts: { demo: snapshots.demo?.transactions.length ?? 0, gmail: snapshots.gmail?.transactions.length ?? 0 },
      setDataset, refresh, busy, error, loadDemo, save,
      saveBudget: (budget) => change(() => store.saveBudget(dataset, budget)),
      clearAll: () => change(async () => {
        await store.clearDataset("demo");
        await store.clearDataset("gmail");
      }),
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("StoreProvider is missing");
  return value;
}
