import { asyncStorageStore } from "./asyncStorageStore";

jest.mock("@react-native-async-storage/async-storage", () => {
  const values = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => values.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
      removeItem: jest.fn(async (key: string) => { values.delete(key); }),
    },
  };
});

test("sender mapping is stored, normalised, and causes a 90-day rescan", async () => {
  await asyncStorageStore.clearDataset("gmail");
  await asyncStorageStore.saveLastSync("gmail", "2026-12-30T00:00:00.000Z");
  await asyncStorageStore.saveSenderMapping("gmail", { address: " TESTER@EXAMPLE.COM ", format: "ganga" });

  const snapshot = await asyncStorageStore.readSnapshot("gmail");
  expect(snapshot.senderMappings).toEqual([{ address: "tester@example.com", format: "ganga" }]);
  expect(snapshot.lastSync).toBeNull();
});

test("clearing Gmail data also clears sender mappings", async () => {
  await asyncStorageStore.saveSenderMapping("gmail", { address: "tester@example.com", format: "konark" });
  await asyncStorageStore.clearDataset("gmail");
  expect((await asyncStorageStore.readSnapshot("gmail")).senderMappings).toEqual([]);
});
