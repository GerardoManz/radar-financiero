export type OfflineQuickOperation = {
  requestId: string;
  ownerScope: string;
  type: "PURCHASE" | "INCOME";
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
  queuedAtIso: string;
};

export const OFFLINE_QUEUE_KEY_PREFIX = "radar-financiero:offline-queue:v2:";
export const ACCOUNTS_CACHE_KEY_PREFIX = "radar-financiero:quick-accounts:v2:";
export const ACTIVE_OWNER_SESSION_KEY = "radar-financiero:active-owner:v2";
const LEGACY_QUEUE_KEY = "radar-financiero:offline-queue:v1";
const LEGACY_ACCOUNTS_KEY = "radar-financiero:quick-accounts:v1";

export const OFFLINE_QUEUE_EVENT = "radar:offline-queue-change";
const MAX_QUEUE_SIZE = 50;

export function offlineQueueStorageKey(ownerScope: string): string {
  return `${OFFLINE_QUEUE_KEY_PREFIX}${ownerScope}`;
}

export function accountsCacheStorageKey(ownerScope: string): string {
  return `${ACCOUNTS_CACHE_KEY_PREFIX}${ownerScope}`;
}

export function parseOfflineQueue(
  raw: string | null,
  expectedOwnerScope?: string,
): OfflineQuickOperation[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidOfflineQuickOperation)
      .filter((item) => !expectedOwnerScope || item.ownerScope === expectedOwnerScope)
      .slice(0, MAX_QUEUE_SIZE);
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
  const sameOwner = current.filter((existing) => existing.ownerScope === item.ownerScope);
  const next = [...sameOwner, item];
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
    typeof candidate.ownerScope === "string" &&
    candidate.ownerScope.length >= 8 &&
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

export function purgeLegacyUnscopedStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_QUEUE_KEY);
    window.localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
  } catch {
    // Ignore restricted storage modes
  }
}

export function getActiveOfflineOwnerScope(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const scope = window.sessionStorage.getItem(ACTIVE_OWNER_SESSION_KEY);
    return scope && scope.length >= 8 ? scope : null;
  } catch {
    return null;
  }
}

export function setActiveOfflineOwnerScope(ownerScope: string): void {
  if (typeof window === "undefined" || ownerScope.length < 8) return;
  purgeLegacyUnscopedStorage();
  try {
    window.sessionStorage.setItem(ACTIVE_OWNER_SESSION_KEY, ownerScope);
    window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_EVENT));
  } catch {
    // Ignore restricted storage modes
  }
}

export function clearOfflineStorageForSignOut(): void {
  if (typeof window === "undefined") return;
  purgeLegacyUnscopedStorage();
  try {
    window.sessionStorage.removeItem(ACTIVE_OWNER_SESSION_KEY);
    const keysToRemove: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (
        key &&
        (key.startsWith(OFFLINE_QUEUE_KEY_PREFIX) || key.startsWith(ACCOUNTS_CACHE_KEY_PREFIX))
      ) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_EVENT));
  } catch {
    // Ignore restricted storage modes
  }
}

export function readBrowserOfflineQueue(ownerScope?: string | null): OfflineQuickOperation[] {
  if (typeof window === "undefined") return [];
  const effectiveOwner = ownerScope ?? getActiveOfflineOwnerScope();
  if (!effectiveOwner) return [];
  try {
    return parseOfflineQueue(
      window.localStorage.getItem(offlineQueueStorageKey(effectiveOwner)),
      effectiveOwner,
    );
  } catch {
    return [];
  }
}

export function writeBrowserOfflineQueue(
  ownerScope: string,
  items: readonly OfflineQuickOperation[],
): void {
  if (typeof window === "undefined" || ownerScope.length < 8) return;
  try {
    const scoped = items.filter((item) => item.ownerScope === ownerScope);
    window.localStorage.setItem(offlineQueueStorageKey(ownerScope), serializeOfflineQueue(scoped));
    window.dispatchEvent(new CustomEvent(OFFLINE_QUEUE_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function addBrowserOfflineOperation(item: OfflineQuickOperation): OfflineQuickOperation[] {
  const next = enqueueOfflineItem(readBrowserOfflineQueue(item.ownerScope), item);
  writeBrowserOfflineQueue(item.ownerScope, next);
  return next;
}

export function removeBrowserOfflineOperation(
  ownerScope: string,
  requestId: string,
): OfflineQuickOperation[] {
  const next = dequeueOfflineItem(readBrowserOfflineQueue(ownerScope), requestId);
  writeBrowserOfflineQueue(ownerScope, next);
  return next;
}

export function readBrowserOfflineQueueCount(ownerScope?: string | null): number {
  return readBrowserOfflineQueue(ownerScope).length;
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
