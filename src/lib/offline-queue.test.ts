import { describe, expect, it } from "vitest";

import {
  dequeueOfflineItem,
  enqueueOfflineItem,
  offlineQueueStorageKey,
  parseOfflineQueue,
  serializeOfflineQueue,
  type OfflineQuickOperation,
} from "./offline-queue";

const ownerA = "owner-scope-aaaaaaaa";
const ownerB = "owner-scope-bbbbbbbb";

const sampleItem: OfflineQuickOperation = {
  requestId: "11111111-1111-4111-8111-111111111111",
  ownerScope: ownerA,
  type: "PURCHASE",
  concept: "Gasolina Pemex",
  amount: "850.00",
  civilDate: "2026-04-17",
  accountId: "acc-1",
  queuedAtIso: "2026-04-17T18:00:00.000Z",
};

describe("offline quick-capture queue", () => {
  it("enqueues, deduplicates by requestId, and dequeues cleanly", () => {
    const first = enqueueOfflineItem([], sampleItem);
    expect(first).toHaveLength(1);

    const dup = enqueueOfflineItem(first, sampleItem);
    expect(dup).toHaveLength(1);

    const second = enqueueOfflineItem(dup, {
      ...sampleItem,
      requestId: "22222222-2222-4222-8222-222222222222",
      concept: "Café OXXO",
      amount: "75.00",
    });
    expect(second).toHaveLength(2);

    const afterRemove = dequeueOfflineItem(second, sampleItem.requestId);
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0]?.concept).toBe("Café OXXO");
  });

  it("isolates storage keys and parsed payloads by ownerScope (SEC-01)", () => {
    expect(offlineQueueStorageKey(ownerA)).not.toBe(offlineQueueStorageKey(ownerB));

    const serialized = serializeOfflineQueue([sampleItem]);
    expect(parseOfflineQueue(serialized, ownerA)).toEqual([sampleItem]);
    expect(parseOfflineQueue(serialized, ownerB)).toEqual([]);
  });

  it("ignores corrupted JSON or invalid payloads without ownerScope", () => {
    expect(parseOfflineQueue(null)).toEqual([]);
    expect(parseOfflineQueue("{not valid")).toEqual([]);
    expect(parseOfflineQueue(JSON.stringify([{ concept: "Missing fields" }]))).toEqual([]);
    expect(
      parseOfflineQueue(
        JSON.stringify([{ ...sampleItem, ownerScope: "" }]),
      ),
    ).toEqual([]);
  });
});
