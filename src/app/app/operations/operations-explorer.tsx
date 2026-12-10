"use client";

import { Filter, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import type { FinancialOperationDto } from "@/data/financial-operations";

import { OperationRow } from "./operation-row";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

export function OperationsExplorer({
  operations,
  totalOperationsCount,
  accounts,
  rowRequestIds,
}: {
  operations: FinancialOperationDto[];
  totalOperationsCount: number;
  accounts: AccountOption[];
  rowRequestIds: Record<string, { reverse: string; replace: string; refund: string; split: string }>;
}) {
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState("all");
  const [accountId, setAccountId] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const activeFilterCount =
    (month !== "all" ? 1 : 0) +
    (accountId !== "all" ? 1 : 0) +
    (type !== "all" ? 1 : 0) +
    (status !== "all" ? 1 : 0);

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
        <div className="space-y-3 rounded-2xl border border-[#e5e1d8] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#858074]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por comercio, categoría o cuenta…"
                aria-label="Buscar operaciones"
                className="min-h-10 w-full rounded-xl border border-[#d3cec2] bg-[#f7f6f2] pl-10 pr-4 text-sm text-[#181816] outline-none placeholder:text-[#858074] focus:border-[#155e4b] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold sm:hidden ${
                showMobileFilters || activeFilterCount > 0
                  ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
                  : "border-[#d3cec2] bg-white text-[#5e5b52]"
              }`}
            >
              <Filter aria-hidden="true" className="size-3.5" />
              Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </button>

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
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3 text-xs font-medium text-[#5e5b52] hover:bg-[#f0eee8] hover:text-[#181816]"
              >
                <X aria-hidden="true" className="size-3.5" />
                Limpiar
              </button>
            ) : null}
          </div>

          <div className={`${showMobileFilters ? "grid" : "hidden"} grid-cols-2 gap-2 sm:grid sm:grid-cols-4`}>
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

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5e5b52]">
            <span className="inline-flex items-center gap-1.5">
              <Filter aria-hidden="true" className="size-3.5 text-[#155e4b]" />
              Mostrando <strong className="text-[#181816]">{filtered.length}</strong> de {operations.length} movimientos recientes
            </span>
            {totalOperationsCount > operations.length ? (
              <span className="rounded-full border border-[#9a6700]/25 bg-[#fef8e7] px-2.5 py-0.5 text-[11px] font-medium text-[#6b4800]">
                Alcance: últimos {operations.length} de {totalOperationsCount} totales (usa Respaldo JSON/CSV para historial completo)
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d3cec2] bg-white p-8 text-center text-sm text-[#5e5b52]">
          {operations.length === 0
            ? "Todavía no hay movimientos registrados. Captura tu primer gasto o escanea un ticket arriba."
            : "Ningún movimiento coincide con los filtros actuales."}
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

const selectClass =
  "min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3 text-xs text-[#181816] outline-none focus:border-[#155e4b]";
