"use client";

import { Filter, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import type { FinancialOperationDto } from "@/data/financial-operations";

import { OperationRow } from "./operation-row";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

export function OperationsExplorer({
  operations,
  accounts,
  rowRequestIds,
}: {
  operations: FinancialOperationDto[];
  accounts: AccountOption[];
  rowRequestIds: Record<string, { reverse: string; replace: string; refund: string; split: string }>;
}) {
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState("all");
  const [accountId, setAccountId] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const availableMonths = useMemo(() => {
    const set = new Set(operations.map((op) => op.civilDate.slice(0, 7)));
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [operations]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return operations.filter((op) => {
      if (month !== "all" && !op.civilDate.startsWith(month)) return false;
      if (accountId !== "all" && !op.accountIds.includes(accountId)) return false;
      if (type !== "all" && op.type !== type) return false;
      if (status !== "all" && op.status !== status) return false;
      if (needle) {
        const hay = `${op.concept} ${op.accountName} ${op.categoryName ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [operations, query, month, accountId, type, status]);

  const hasFilters = Boolean(query.trim()) || month !== "all" || accountId !== "all" || type !== "all" || status !== "all";

  return (
    <div className="space-y-4">
      {operations.length > 0 ? (
        <div className="space-y-3 rounded-3xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por comercio, categoría o cuenta…"
                aria-label="Buscar operaciones"
                className="min-h-11 w-full rounded-xl border border-white/10 bg-black/30 pl-10 pr-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-emerald-400/60"
              />
            </div>

            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setMonth("all");
                  setAccountId("all");
                  setType("all");
                  setStatus("all");
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/12"
              >
                <X aria-hidden="true" className="size-3.5" />
                Limpiar
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <select
              aria-label="Filtrar por mes"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className={selectClass}
            >
              <option value="all">Todos los meses</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <select
              aria-label="Filtrar por cuenta"
              value={accountId}
              onChange={(event) => setAccountId(event.target.value)}
              className={selectClass}
            >
              <option value="all">Todas las cuentas</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>{acc.name}</option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tipo"
              value={type}
              onChange={(event) => setType(event.target.value)}
              className={selectClass}
            >
              <option value="all">Todos los tipos</option>
              <option value="PURCHASE">Compras</option>
              <option value="INCOME">Ingresos</option>
              <option value="TRANSFER">Transferencias</option>
              <option value="CARD_PAYMENT">Pagos tarjeta</option>
              <option value="REFUND">Devoluciones</option>
              <option value="REVERSAL">Reversos</option>
            </select>

            <select
              aria-label="Filtrar por estado"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={selectClass}
            >
              <option value="all">Todos los estados</option>
              <option value="POSTED">Publicadas</option>
              <option value="REVERSED">Revertidas</option>
              <option value="PENDING">Pendientes</option>
              <option value="VOIDED">Anuladas</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Filter aria-hidden="true" className="size-3.5 text-emerald-300" />
              Mostrando <strong className="text-white">{filtered.length}</strong> de {operations.length} operaciones
            </span>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-6 text-center text-sm text-zinc-400">
          {operations.length === 0
            ? "No hay operaciones personales todavía. Escanea un ticket o registra tu primer movimiento abajo."
            : "Ninguna operación coincide con los filtros actuales."}
        </div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {filtered.map((operation) => {
              const ids = rowRequestIds[operation.id];
              return (
                <motion.div
                  key={operation.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                >
                  <OperationRow
                    operation={operation}
                    accounts={accounts}
                    defaultDate={operation.civilDate}
                    reverseRequestId={ids?.reverse ?? operation.id}
                    replaceRequestId={ids?.replace ?? operation.id}
                    refundRequestId={ids?.refund ?? operation.id}
                    splitRequestId={ids?.split ?? operation.id}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

const selectClass = "min-h-10 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-xs text-zinc-200 outline-none focus:border-emerald-400/60";
