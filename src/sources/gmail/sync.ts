import type { TransactionStore } from "../../data/store";
import type { RawEmail } from "../../domain/types";
import { importEmails } from "../../features/importEmails";
import { getAccessToken } from "./auth";

const BASE = "https://gmail.googleapis.com/gmail/v1/users/me/messages";
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
  headers?: { name: string; value: string }[];
}

interface GmailMessage {
  id: string;
  internalDate?: string;
  payload?: GmailPart;
}

interface GmailPage {
  messages?: { id: string }[];
  nextPageToken?: string;
}

export interface SyncResult {
  status: "ok" | "Reconnect Gmail";
  checked: number;
  matched: number;
  inserted: number;
  skipped: number;
  lastSync: string | null;
}

class AuthFailure extends Error {}

async function gmailReason(response: Response): Promise<string> {
  try {
    const body = await response.json() as { error?: { errors?: { reason?: string }[]; status?: string } };
    return body.error?.errors?.[0]?.reason ?? body.error?.status ?? "unknown";
  } catch {
    return "unknown";
  }
}

const wait = (attempt: number) => new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));

function decodeBase64Url(encoded: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of encoded.replace(/=+$/, "")) {
    const digit = alphabet.indexOf(char);
    if (digit < 0) throw new Error("Invalid Gmail body encoding");
    buffer = (buffer << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 255);
      buffer &= (1 << bits) - 1;
    }
  }
  return decodeURIComponent(bytes.map((byte) => `%${byte.toString(16).padStart(2, "0")}`).join(""));
}

function findBody(part: GmailPart, mimeType: string): string | null {
  if (part.mimeType?.toLowerCase() === mimeType && part.body?.data) {
    return decodeBase64Url(part.body.data);
  }
  for (const child of part.parts ?? []) {
    const body = findBody(child, mimeType);
    if (body !== null) return body;
  }
  return null;
}

function plainBody(payload: GmailPart): string | null {
  const text = findBody(payload, "text/plain");
  if (text !== null) return text;
  const html = findBody(payload, "text/html");
  if (html === null) return null;
  return html.replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|li|td|th|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&#(?:x([0-9a-f]+)|([0-9]+));/gi, (_entity, hex: string | undefined, decimal: string | undefined) => {
      const point = Number.parseInt(hex ?? decimal ?? "", hex ? 16 : 10);
      return Number.isFinite(point) && point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function rawEmail(message: GmailMessage): RawEmail | null {
  if (!message.payload) return null;
  const body = plainBody(message.payload);
  if (!body) return null;
  const headers = message.payload.headers ?? [];
  const header = (name: string) => headers.find((item) => item.name.toLowerCase() === name)?.value ?? "";
  const fromHeader = header("from");
  const from = (/<([^<>]+)>/.exec(fromHeader)?.[1] ?? fromHeader).trim();
  if (!from) return null;
  return { id: message.id, from, subject: header("subject"), body, receivedAt: new Date(Number(message.internalDate)).toISOString() };
}

async function requestJson<T>(path: string, token: string): Promise<T> {
  for (let attempt = 0; attempt <= 3; attempt++) {
    let response: Response;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      response = await fetch(`${BASE}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        redirect: "error",
        signal: controller.signal,
      });
    } catch (cause) {
      if (attempt === 3) throw cause;
      await wait(attempt);
      continue;
    } finally {
      clearTimeout(timeout);
    }
    if (response.status === 401) throw new AuthFailure("Reconnect Gmail");
    if (response.status === 403) {
      const reason = await gmailReason(response);
      if (reason === "rateLimitExceeded" || reason === "userRateLimitExceeded") {
        if (attempt === 3) throw new Error("Gmail is temporarily rate limited. Try syncing again later.");
        await wait(attempt);
        continue;
      }
      throw new Error(`Gmail access denied (403: ${reason}). Check Gmail API access and the read-only permission.`);
    }
    if (response.ok) {
      try {
        return await response.json() as T;
      } catch (cause) {
        if (attempt === 3) throw cause;
        await wait(attempt);
        continue;
      }
    }
    if (attempt === 3 || (response.status !== 429 && response.status < 500)) {
      throw new Error(`Gmail request failed (${response.status})`);
    }
    await wait(attempt);
  }
  throw new Error("Gmail request failed");
}

export async function syncGmail(
  store: TransactionStore,
  onProgress?: (scanned: number) => void,
  rescanLast90Days = false,
): Promise<SyncResult> {
  const snapshot = await store.readSnapshot("gmail");
  const checkpoint = snapshot.lastSync;
  let token: string | null;
  try {
    token = await getAccessToken();
  } catch {
    return { status: "Reconnect Gmail", checked: 0, matched: 0, inserted: 0, skipped: 0, lastSync: checkpoint };
  }
  if (!token) return { status: "Reconnect Gmail", checked: 0, matched: 0, inserted: 0, skipped: 0, lastSync: checkpoint };

  const captured = Date.now();
  const cutoff = captured - 90 * DAY_MS;
  const previous = checkpoint && !rescanLast90Days ? Date.parse(checkpoint) - HOUR_MS : cutoff;
  const start = Math.max(cutoff, Number.isFinite(previous) ? previous : cutoff);
  const senders = [
    "alerts@sahyadribank.example.com", "alerts@gangabank.example.com",
    "noreply@konarkbank.example.com", "no_reply@email.apple.com",
    ...snapshot.senderMappings.map((mapping) => mapping.address),
  ];
  const search = `after:${Math.floor(start / 1000)} from:(${[...new Set(senders)].join(" OR ")})`;
  const query = `?q=${encodeURIComponent(search)}`;
  let inserted = 0;
  let matched = 0;
  let skipped = 0;
  let scanned = 0;
  let nextPageToken: string | undefined;
  const seenPageTokens = new Set<string>();
  try {
    do {
      const pagePath = query + (nextPageToken ? `&pageToken=${encodeURIComponent(nextPageToken)}` : "");
      const page = await requestJson<GmailPage>(pagePath, token);
      const emails: RawEmail[] = [];
      const items = page.messages ?? [];
      for (let offset = 0; offset < items.length; offset += 5) {
        const batch = await Promise.all(items.slice(offset, offset + 5).map((item) =>
          requestJson<GmailMessage>(`/${encodeURIComponent(item.id)}?format=full`, token)
        ));
        for (const message of batch) {
          const received = Number(message.internalDate);
          if (!Number.isFinite(received) || received < cutoff) continue;
          const email = rawEmail(message);
          if (email) emails.push(email);
        }
        scanned += batch.length;
        onProgress?.(scanned);
      }
      const counts = await importEmails(emails, store, "gmail", snapshot.senderMappings);
      matched += counts.inserted + counts.skipped;
      inserted += counts.inserted;
      skipped += (page.messages ?? []).length - counts.inserted;
      nextPageToken = page.nextPageToken;
      if (nextPageToken) {
        if (seenPageTokens.has(nextPageToken)) throw new Error("Repeated Gmail page token");
        seenPageTokens.add(nextPageToken);
      }
    } while (nextPageToken);
    const lastSync = new Date(captured).toISOString();
    await store.saveLastSync("gmail", lastSync);
    return { status: "ok", checked: scanned, matched, inserted, skipped, lastSync };
  } catch (cause) {
    if (cause instanceof AuthFailure) {
      return { status: "Reconnect Gmail", checked: scanned, matched, inserted, skipped, lastSync: checkpoint };
    }
    throw cause;
  }
}
