"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { createQuickOperationAction } from "@/app/app/operations/actions";
import {
  getActiveOfflineOwnerScope,
  purgeLegacyUnscopedStorage,
  readBrowserOfflineQueue,
  readBrowserOfflineQueueCount,
  removeBrowserOfflineOperation,
  setActiveOfflineOwnerScope,
  subscribeOfflineQueue,
} from "@/lib/offline-queue";

function subscribeOnline(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

export function PwaRegistrar() {
  const router = useRouter();
  const pathname = usePathname();
  const isPrivateRoute = pathname.startsWith("/app");

  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true);
  const queueCount = useSyncExternalStore(
    subscribeOfflineQueue,
    () => (isPrivateRoute ? readBrowserOfflineQueueCount() : 0),
    () => 0,
  );
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    purgeLegacyUnscopedStorage();
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      // In development, unregister any stale SW and clear static caches so HMR/dev chunks never go stale
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
        .catch(() => {});
      if ("caches" in window) {
        window.caches
          .keys()
          .then((keys) => Promise.all(keys.map((key) => window.caches.delete(key))))
          .catch(() => {});
      }
      return;
    }

    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Ignore SW registration errors on non-HTTPS local LAN testing
    });
  }, []);

  // Keep active ownerScope synced with current authenticated session on /app routes
  useEffect(() => {
    if (!isPrivateRoute || !isOnline) return;
    let canceled = false;
    fetch("/api/accounts-summary", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ownerScope?: string } | null) => {
        if (canceled || !data?.ownerScope) return;
        setActiveOfflineOwnerScope(data.ownerScope);
      })
      .catch(() => {
        // Offline or unauthenticated
      });
    return () => {
      canceled = true;
    };
  }, [isPrivateRoute, isOnline]);

  const flushOfflineQueue = useCallback(async () => {
    if (
      !isPrivateRoute ||
      syncingRef.current ||
      typeof navigator === "undefined" ||
      !navigator.onLine
    ) {
      return;
    }

    let ownerScope = getActiveOfflineOwnerScope();
    try {
      const verify = await fetch("/api/accounts-summary", { cache: "no-store" });
      if (!verify.ok) return;
      const data = (await verify.json()) as { ownerScope?: string };
      if (!data.ownerScope) return;
      if (ownerScope && ownerScope !== data.ownerScope) {
        // Session switched to a different user: never sync previous user's queue
        setActiveOfflineOwnerScope(data.ownerScope);
        return;
      }
      ownerScope = data.ownerScope;
      setActiveOfflineOwnerScope(ownerScope);
    } catch {
      return;
    }

    const pending = readBrowserOfflineQueue(ownerScope);
    if (pending.length === 0) return;

    syncingRef.current = true;
    setSyncing(true);
    let syncedCount = 0;

    try {
      for (const item of pending) {
        if (item.ownerScope !== ownerScope) continue;
        try {
          const result = await createQuickOperationAction({
            requestId: item.requestId,
            type: item.type,
            concept: item.concept,
            amount: item.amount,
            civilDate: item.civilDate,
            accountId: item.accountId,
          });

          if (result.ok) {
            removeBrowserOfflineOperation(ownerScope, item.requestId);
            syncedCount += 1;
          }
        } catch {
          // Stop flushing if network drops mid-sync; retry on next online event
          break;
        }
      }

      if (syncedCount > 0) {
        setSyncNotice(
          `${syncedCount} ${syncedCount === 1 ? "operación offline sincronizada" : "operaciones offline sincronizadas"}`,
        );
        router.refresh();
        window.setTimeout(() => setSyncNotice(null), 4000);
      }
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [isPrivateRoute, router]);

  useEffect(() => {
    if (!isPrivateRoute || !isOnline || queueCount === 0) return;
    const timer = window.setTimeout(() => {
      void flushOfflineQueue();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isPrivateRoute, isOnline, queueCount, flushOfflineQueue]);

  const showBanner = !isOnline || (isPrivateRoute && (syncing || queueCount > 0 || syncNotice !== null));

  return (
    <AnimatePresence>
      {showBanner ? (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-3 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#e5e1d8] bg-white/95 px-4 py-2 text-xs font-medium text-[#181816] shadow-md backdrop-blur-sm"
        >
          {!isOnline ? (
            <>
              <CloudOff aria-hidden="true" className="size-3.5 text-[#9a6700]" />
              <span>
                Sin conexión
                {isPrivateRoute && queueCount > 0 ? ` · ${queueCount} en cola` : ""}
              </span>
            </>
          ) : syncing ? (
            <>
              <RefreshCw aria-hidden="true" className="size-3.5 animate-spin text-[#155e4b]" />
              <span>Sincronizando pendientes…</span>
            </>
          ) : syncNotice ? (
            <span className="text-[#155e4b]">{syncNotice}</span>
          ) : (
            <button
              type="button"
              onClick={() => void flushOfflineQueue()}
              className="inline-flex items-center gap-1.5 text-[#9a6700] hover:text-[#181816]"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              <span>Reintentar {queueCount} pendiente{queueCount === 1 ? "" : "s"}</span>
            </button>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
