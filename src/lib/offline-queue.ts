export type OfflineQuickOperation = {
  requestId: string;
  type: "PURCHASE" | "INCOME";
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
  queuedAtIso: string;
};

export const OFFLINE_QUEUE_STORAGE_KEY = "radar-financiero:offline-queue:v1";
export const OFFLINE_QUEUE_EVENT = "radar:offline-queue-change";
const MAX_QUEUE_SIZE = 50;

export function parseOfflineQueue(raw: string | null): OfflineQuickOperation[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidOfflineQuickOperation).slice(0, MAX_QUEUE_SIZE);
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(
  current: readonly OfflineQuickOperation[],
  item: OfflineQuickOperation,
): OfflineQuickOperation[] {
  if (!isValidOfflineQuickOperation(item)) return [...current];
  if (current.some((existing) => existing.requestId === item.requestId)) {
    return [...current];
  }
  const next = [...current, item];
  return next.length > MAX_QUEUE_SIZE ? next.slice(next.length - MAX_QUEUE_SIZE) : next;
}

export function dequeueOfflineItem(
  current: readonly OfflineQuickOperation[],
  requestId: string,
): OfflineQuickOperation[] {
  return current.filter((item) => item.requestId !== requestId);
}

export function serializeOfflineQueue(items: readonly OfflineQuickOperation[]): string {
  return JSON.stringify(items);
}

function isValidOfflineQuickOperation(value: unknown): value is OfflineQuickOperation {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.requestId === "string" &&
    candidate.requestId.length >= 8 &&
    (candidate.type === "PURCHASE" || candidate.type === "INCOME") &&
    typeof candidate.concept === "string" &&
    candidate.concept.trim().length > 0 &&
    typeof candidate.amount === "string" &&
    candidate.amount.trim().length > 0 &&
    typeof candidate.civilDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.civilDate) &&
    typeof candidate.accountId === "string" &&
    candidate.accountId.trim().length > 0 &&
    typeof candidate.queuedAtIso === "string"
  );
}

export function readBrowserOfflineQueue(): OfflineQuickOperation[] {
  if (typeof window === "undefined") return [];
  try {
    return parseOfflineQueue(window.localStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeBrowserOfflineQueue(items: readonly OfflineQuickOperation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, serializeOfflineQueue(items));
    window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function addBrowserOfflineOperation(item: OfflineQuickOperation): OfflineQuickOperation[] {
  const next = enqueueOfflineItem(readBrowserOfflineQueue(), item);
  writeBrowserOfflineQueue(next);
  return next;
}

export function removeBrowserOfflineOperation(requestId: string): OfflineQuickOperation[] {
  const next = dequeueOfflineItem(readBrowserOfflineQueue(), requestId);
  writeBrowserOfflineQueue(next);
  return next;
}

export function readBrowserOfflineQueueCount(): number {
  return readBrowserOfflineQueue().length;
}

export function subscribeOfflineQueue(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(OFFLINE_QUEUE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(OFFLINE_QUEUE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
