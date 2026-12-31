import type { Snapshot, TransactionStore } from "../../data/store";
import type { Transaction } from "../../domain/transaction";
import { getAccessToken } from "./auth";
import { syncGmail } from "./sync";

jest.mock("./auth", () => ({ getAccessToken: jest.fn() }));

const NOW = Date.parse("2026-12-30T12:00:00.000Z");
const ALERT = "Rs 1,250.00 debited from a/c **5678 on 29-Dec-26 14:22 via UPI to chai.demo@okexample. UPI Ref No 412345678901.";

function encoded(text: string): string {
  return Buffer.from(text, "utf8").toString("base64url");
}

function message(id: string, body = ALERT, from = "alerts@gangabank.example.com", internalDate = NOW - 1000, mimeType = "text/plain") {
  return {
    id, internalDate: String(internalDate),
    payload: {
      mimeType, body: { data: encoded(body) },
      headers: [{ name: "From", value: `Demo Sender <${from}>` }, { name: "Subject", value: "Alert" }],
    },
  };
}

function response(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function memoryStore(mappings: Snapshot["senderMappings"] = []) {
  const snapshot: Snapshot = {
    version: 1, transactions: [], rules: [], budgets: [], tags: [], lastSync: null, senderMappings: mappings,
  };
  const store: TransactionStore = {
    async readSnapshot() { return snapshot; },
    async importBatch(_dataset, rows) {
      let inserted = 0;
      for (const row of rows) {
        if (snapshot.transactions.some((old) => old.sourceId === row.sourceId)) continue;
        snapshot.transactions.push(row as Transaction);
        inserted++;
      }
      return { inserted, skipped: rows.length - inserted };
    },
    async updateTransaction() {},
    async saveRule() {},
    async saveBudget() {},
    async saveLastSync(_dataset, timestamp) { snapshot.lastSync = timestamp; },
    async saveSenderMapping() {},
    async removeSenderMapping() {},
    async clearDataset() { snapshot.transactions = []; snapshot.lastSync = null; },
  };
  return { store, snapshot };
}

const originalFetch = global.fetch;
let fetchMock: jest.Mock;

beforeEach(() => {
  jest.spyOn(Date, "now").mockReturnValue(NOW);
  jest.mocked(getAccessToken).mockResolvedValue("test-token");
  fetchMock = jest.fn();
  global.fetch = fetchMock;
});

afterEach(() => {
  jest.restoreAllMocks();
  global.fetch = originalFetch;
});

test("follows every page token, fetches full messages, and decodes base64url UTF-8", async () => {
  const { store, snapshot } = memoryStore();
  const unicodeAlert = ALERT.replace("chai.demo@okexample", "Café Demo");
  fetchMock
    .mockResolvedValueOnce(response({ messages: [{ id: "m1" }], nextPageToken: "next+page" }))
    .mockResolvedValueOnce(response(message("m1", unicodeAlert)))
    .mockResolvedValueOnce(response({ messages: [{ id: "m2" }] }))
    .mockResolvedValueOnce(response(message("m2", ALERT.replace("412345678901", "412345678902"))));

  const progress = jest.fn();
  const result = await syncGmail(store, progress);
  expect(result).toMatchObject({ status: "ok", checked: 2, matched: 2, inserted: 2, skipped: 0 });
  expect(snapshot.transactions.map((row) => row.sourceId)).toEqual(["m1", "m2"]);
  expect(snapshot.transactions[0].counterparty).toBe("Café Demo");
  expect(progress).toHaveBeenLastCalledWith(2);
  expect(fetchMock.mock.calls[0][0]).toContain(`after%3A${Math.floor((NOW - 90 * 86400000) / 1000)}`);
  expect(fetchMock.mock.calls[1][0]).toContain("/m1?format=full");
  expect(fetchMock.mock.calls[2][0]).toContain("pageToken=next%2Bpage");
  expect(fetchMock.mock.calls.every(([url]) => String(url).startsWith("https://gmail.googleapis.com/"))).toBe(true);
});

test("applies the exact 90-day cutoff and saves only after all pages complete", async () => {
  const { store, snapshot } = memoryStore();
  const cutoff = NOW - 90 * 86400000;
  fetchMock
    .mockResolvedValueOnce(response({ messages: [{ id: "old" }, { id: "recent" }] }))
    .mockResolvedValueOnce(response(message("old", ALERT, undefined, cutoff - 1)))
    .mockResolvedValueOnce(response(message("recent", ALERT, undefined, cutoff)));

  const result = await syncGmail(store);
  expect(result.inserted).toBe(1);
  expect(result.skipped).toBe(1);
  expect(snapshot.transactions[0].sourceId).toBe("recent");
  expect(snapshot.lastSync).toBe(new Date(NOW).toISOString());
});

test("second sync replays the overlap but inserts no duplicate", async () => {
  const { store } = memoryStore();
  fetchMock.mockImplementation(async (url: string) => response(
    url.includes("format=full") ? message("m1") : { messages: [{ id: "m1" }] },
  ));

  expect((await syncGmail(store)).inserted).toBe(1);
  const second = await syncGmail(store);
  expect(second).toMatchObject({ status: "ok", inserted: 0, skipped: 1 });
  expect(fetchMock.mock.calls[2][0]).toContain(`after%3A${Math.floor((NOW - 3600000) / 1000)}`);
});

test("mapped forwarded sender uses the chosen bank format and HTML fallback", async () => {
  const { store, snapshot } = memoryStore([{ address: "tester@example.com", format: "ganga" }]);
  const html = `<p>Forwarded message</p><p>${ALERT}</p>`;
  fetchMock
    .mockResolvedValueOnce(response({ messages: [{ id: "forwarded" }] }))
    .mockResolvedValueOnce(response(message("forwarded", html, "tester@example.com", NOW - 1000, "text/html")));

  expect((await syncGmail(store)).inserted).toBe(1);
  expect(snapshot.transactions[0].formatId).toBe("ganga");
  expect(decodeURIComponent(fetchMock.mock.calls[0][0])).toContain("tester@example.com");
});

test("mapped Sahyadri forwarding tolerates its changed subject and mail preamble", async () => {
  const { store, snapshot } = memoryStore([{ address: "tester@example.com", format: "sahyadri" }]);
  const forwarded = [
    "Forwarded message",
    "From: Sahyadri Bank",
    "Sahyadri Bank A/c XX1234",
    "UPI DEBIT: Rs. 100.00",
    "On: 29/12/2026 14:22 IST",
    "To: Cafe Demo",
    "Ref: 100001",
  ].join("\n");
  fetchMock
    .mockResolvedValueOnce(response({ messages: [{ id: "sahyadri-forward" }] }))
    .mockResolvedValueOnce(response(message("sahyadri-forward", forwarded, "tester@example.com")));

  expect((await syncGmail(store)).inserted).toBe(1);
  expect(snapshot.transactions[0].formatId).toBe("sahyadri");
});

test("imports an HTML Apple invoice with a stale sender mapping and escaped rupee sign", async () => {
  const { store, snapshot } = memoryStore([{ address: "no_reply@email.apple.com", format: "sahyadri" }]);
  const html = `<h1>Tax Invoice</h1><p>22 December 2026</p><p>Order ID: TESTHTML44</p>` +
    `<p>Apple Account: demo@example.com</p><table><tr><td>YouTube</td><td>&#8377;199.00</td></tr></table>` +
    `<h2>Billing and Payment</h2><table><tr><td>Subtotal</td><td>&#8377;168.64</td></tr>` +
    `<tr><td>IGST charged at 18%</td><td>&#8377;30.36</td></tr>` +
    `<tr><td>demo.pay@okexample</td><td>&#8377;199.00</td></tr></table>`;
  fetchMock
    .mockResolvedValueOnce(response({ messages: [{ id: "apple-html" }] }))
    .mockResolvedValueOnce(response(message("apple-html", html, "no_reply@email.apple.com", NOW - 1000, "text/html")));

  expect(await syncGmail(store)).toMatchObject({ checked: 1, matched: 1, inserted: 1 });
  expect(snapshot.transactions[0]).toMatchObject({ amountPaise: 19900, counterparty: "YouTube", category: "Entertainment", formatId: "apple-receipt" });
});

test("explicit rescan revisits the full 90-day window after adding a format", async () => {
  const { store, snapshot } = memoryStore();
  snapshot.lastSync = "2026-12-29T00:00:00.000Z";
  fetchMock.mockResolvedValueOnce(response({ messages: [] }));

  await syncGmail(store, undefined, true);
  expect(fetchMock.mock.calls[0][0]).toContain(`after%3A${Math.floor((NOW - 90 * 86400000) / 1000)}`);
});

test("reports checked emails separately from alerts matching the selected bank format", async () => {
  const { store, snapshot } = memoryStore([{ address: "no_reply@email.apple.com", format: "sahyadri" }]);
  fetchMock
    .mockResolvedValueOnce(response({ messages: [{ id: "apple-notice" }] }))
    .mockResolvedValueOnce(response(message("apple-notice", "Your account statement is ready.", "no_reply@email.apple.com")));

  expect(await syncGmail(store)).toMatchObject({ status: "ok", checked: 1, matched: 0, inserted: 0, skipped: 1 });
  expect(snapshot.transactions).toHaveLength(0);
});

test("HTTP 401 asks to reconnect without changing data or checkpoint", async () => {
  const { store, snapshot } = memoryStore();
  snapshot.lastSync = "2026-12-29T00:00:00.000Z";
  fetchMock.mockResolvedValueOnce(response({}, 401));
  const result = await syncGmail(store);
  expect(result.status).toBe("Reconnect Gmail");
  expect(snapshot.lastSync).toBe("2026-12-29T00:00:00.000Z");
  expect(snapshot.transactions).toEqual([]);
});

test("rate-limit 403 retries instead of asking the user to reconnect", async () => {
  const { store, snapshot } = memoryStore();
  fetchMock
    .mockResolvedValueOnce(response({ error: { errors: [{ reason: "userRateLimitExceeded" }] } }, 403))
    .mockResolvedValueOnce(response({ messages: [{ id: "m1" }] }))
    .mockResolvedValueOnce(response(message("m1")));

  expect((await syncGmail(store)).status).toBe("ok");
  expect(snapshot.transactions).toHaveLength(1);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("permission 403 reports its safe reason without a reconnect loop", async () => {
  const { store, snapshot } = memoryStore();
  fetchMock.mockResolvedValueOnce(response({ error: { errors: [{ reason: "insufficientPermissions" }] } }, 403));

  await expect(syncGmail(store)).rejects.toThrow("403: insufficientPermissions");
  expect(snapshot.lastSync).toBeNull();
});

test("network failure retries and an incomplete later page leaves checkpoint unchanged", async () => {
  const { store, snapshot } = memoryStore();
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  fetchMock
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(response({ messages: [{ id: "m1" }], nextPageToken: "page-2" }))
    .mockResolvedValueOnce(response(message("m1")))
    .mockResolvedValueOnce(response({}, 401));

  expect((await syncGmail(store)).status).toBe("Reconnect Gmail");
  expect(snapshot.transactions).toHaveLength(1);
  expect(snapshot.lastSync).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(4);
  expect(log).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
});

test("network errors stop after three retries without advancing the checkpoint", async () => {
  const { store, snapshot } = memoryStore();
  snapshot.lastSync = "2026-12-29T00:00:00.000Z";
  fetchMock.mockRejectedValue(new Error("offline"));

  await expect(syncGmail(store)).rejects.toThrow("offline");
  expect(fetchMock).toHaveBeenCalledTimes(4);
  expect(snapshot.lastSync).toBe("2026-12-29T00:00:00.000Z");
}, 10000);
