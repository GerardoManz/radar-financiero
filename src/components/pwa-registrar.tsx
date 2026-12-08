"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { createQuickOperationAction } from "@/app/app/operations/actions";
import {
  readBrowserOfflineQueue,
  readBrowserOfflineQueueCount,
  removeBrowserOfflineOperation,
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
  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true);
  const queueCount = useSyncExternalStore(subscribeOfflineQueue, readBrowserOfflineQueueCount, () => 0);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Ignore SW registration errors on non-HTTPS local LAN testing
    });
  }, []);

  const flushOfflineQueue = useCallback(async () => {
    if (syncingRef.current || typeof navigator === "undefined" || !navigator.onLine) return;
    const pending = readBrowserOfflineQueue();
    if (pending.length === 0) return;

    syncingRef.current = true;
    setSyncing(true);
    let syncedCount = 0;

    try {
      for (const item of pending) {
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
            removeBrowserOfflineOperation(item.requestId);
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
  }, [router]);

  useEffect(() => {
    if (!isOnline || queueCount === 0) return;
    const timer = window.setTimeout(() => {
      void flushOfflineQueue();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOnline, queueCount, flushOfflineQueue]);

  const showBanner = !isOnline || syncing || queueCount > 0 || syncNotice !== null;

  return (
    <AnimatePresence>
      {showBanner ? (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-3 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#0e141c]/95 px-4 py-2 text-xs font-medium text-zinc-100 shadow-2xl backdrop-blur-md"
        >
          {!isOnline ? (
            <>
              <CloudOff aria-hidden="true" className="size-3.5 text-amber-400" />
              <span>
                Modo sin conexión
                {queueCount > 0 ? ` · ${queueCount} en cola` : ""}
              </span>
            </>
          ) : syncing ? (
            <>
              <RefreshCw aria-hidden="true" className="size-3.5 animate-spin text-emerald-400" />
              <span>Sincronizando cola offline…</span>
            </>
          ) : syncNotice ? (
            <span className="text-emerald-300">{syncNotice}</span>
          ) : (
            <button
              type="button"
              onClick={() => void flushOfflineQueue()}
              className="inline-flex items-center gap-1.5 text-amber-200 hover:text-white"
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
