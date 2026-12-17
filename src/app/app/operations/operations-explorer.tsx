"use client";

import { ArchiveRestore, CheckCircle2, ChevronDown, Filter, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import type { FinancialOperationDto } from "@/data/financial-operations";

import { loadMoreOperationsAction } from "./actions";
import { OperationRow } from "./operation-row";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

function isCanceledOrReversalOperation(op: FinancialOperationDto): boolean {
  return op.status === "REVERSED" || op.status === "VOIDED" || op.type === "REVERSAL";
}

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
  const [bucket, setBucket] = useState<"active" | "canceled">("active");
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState("all");
  const [accountId, setAccountId] = useState("all");
  const [type, setType] = useState("all");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [extraOperations, setExtraOperations] = useState<FinancialOperationDto[]>([]);
  const [extraRequestIds, setExtraRequestIds] = useState<
    Record<string, { reverse: string; replace: string; refund: string; split: string }>
  >({});
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const allOperations = useMemo(() => {
    if (extraOperations.length === 0) return operations;
    const seen = new Set(operations.map((op) => op.id));
    const merged = [...operations];
    for (const op of extraOperations) {
      if (!seen.has(op.id)) {
        seen.add(op.id);
        merged.push(op);
      }
    }
    return merged;
  }, [operations, extraOperations]);

  const mergedRequestIds = useMemo(
    () => ({ ...extraRequestIds, ...rowRequestIds }),
    [extraRequestIds, rowRequestIds],
  );

  const activeOperations = useMemo(
    () => allOperations.filter((op) => !isCanceledOrReversalOperation(op)),
    [allOperations],
  );
  const canceledOperations = useMemo(
    () => allOperations.filter((op) => isCanceledOrReversalOperation(op)),
    [allOperations],
  );

  const basePool = bucket === "active" ? activeOperations : canceledOperations;

  const activeFilterCount =
    (month !== "all" ? 1 : 0) +
    (accountId !== "all" ? 1 : 0) +
    (type !== "all" ? 1 : 0);

  const availableMonths = useMemo(() => {
    const set = new Set(allOperations.map((op) => op.civilDate.slice(0, 7)));
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [allOperations]);

  const remainingToLoad = Math.max(0, totalOperationsCount - allOperations.length);

  async function handleLoadMore() {
    if (loadingMore || remainingToLoad <= 0) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await loadMoreOperationsAction(allOperations.length);
      if (!response.ok) {
        setLoadMoreError(response.message ?? "No fue posible cargar movimientos anteriores.");
        return;
      }
      if (response.operations.length > 0) {
        setExtraOperations((prev) => [...prev, ...response.operations]);
        setExtraRequestIds((prev) => ({ ...prev, ...response.rowRequestIds }));
      }
    } catch {
      setLoadMoreError("No fue posible cargar movimientos anteriores.");
    } finally {
      setLoadingMore(false);
    }
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return basePool.filter((op) => {
      if (month !== "all" && !op.civilDate.startsWith(month)) return false;
      if (accountId !== "all" && !op.accountIds.includes(accountId)) return false;
      if (type !== "all" && op.type !== type) return false;
      if (needle) {
        const hay = `${op.concept} ${op.accountName} ${op.categoryName ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [basePool, query, month, accountId, type]);

  const hasFilters = Boolean(query.trim()) || month !== "all" || accountId !== "all" || type !== "all";

  return (
    <div className="space-y-4">
      {/* Separate space for Active operations vs Canceled / Reversed operations */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e1d8] bg-white p-3.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
        <div className="inline-flex rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-1">
          <button
            type="button"
            onClick={() => setBucket("active")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition ${
              bucket === "active"
                ? "bg-[#155e4b] text-white"
                : "text-[#5e5b52] hover:text-[#181816]"
            }`}
          >
            <CheckCircle2 aria-hidden="true" className="size-3.5" />
            Vigentes ({activeOperations.length})
          </button>

          <button
            type="button"
            onClick={() => setBucket("canceled")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition ${
              bucket === "canceled"
                ? "bg-[#181816] text-white"
                : "text-[#5e5b52] hover:text-[#181816]"
            }`}
          >
            <ArchiveRestore aria-hidden="true" className="size-3.5" />
            Canceladas y reversos ({canceledOperations.length})
          </button>
        </div>

        <p className="text-xs text-[#5e5b52]">
          {bucket === "active"
            ? "Solo operaciones activas que cuentan en tus saldos."
            : "Respaldo de operaciones canceladas o corregidas, separadas para no saturar tu lista."}
        </p>
      </div>

      {basePool.length > 0 ? (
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
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3 text-xs font-medium text-[#5e5b52] hover:bg-[#f0eee8] hover:text-[#181816]"
              >
                <X aria-hidden="true" className="size-3.5" />
                Limpiar
              </button>
            ) : null}
          </div>

          <div className={`${showMobileFilters ? "grid" : "hidden"} grid-cols-1 gap-2 sm:grid sm:grid-cols-3`}>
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
              {bucket === "canceled" ? <option value="REVERSAL">Reversos</option> : null}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5e5b52]">
            <span className="inline-flex items-center gap-1.5">
              <Filter aria-hidden="true" className="size-3.5 text-[#155e4b]" />
              Mostrando <strong className="text-[#181816]">{filtered.length}</strong> de {basePool.length} en este apartado
            </span>
            {remainingToLoad > 0 ? (
              <span className="rounded-full border border-[#9a6700]/25 bg-[#fef8e7] px-2.5 py-0.5 text-[11px] font-medium text-[#6b4800]">
                Cargados {allOperations.length} de {totalOperationsCount} movimientos totales
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d3cec2] bg-white p-8 text-center text-sm text-[#5e5b52]">
          {basePool.length === 0
            ? bucket === "active"
              ? "Todavía no tienes operaciones vigentes registradas."
              : "No tienes operaciones canceladas ni reversos. Cuando canceles una operación, se guardará aquí aparte sin saturar tu lista principal."
            : "Ningún movimiento coincide con los filtros actuales."}
        </div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {filtered.map((operation) => {
              const ids = mergedRequestIds[operation.id];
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

      {remainingToLoad > 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#e5e1d8] bg-white p-4 text-center shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d6e7df] bg-[#eaf3ef] px-4 text-xs font-semibold text-[#155e4b] transition hover:bg-[#dcece4] disabled:opacity-60"
          >
            <ChevronDown aria-hidden="true" className="size-4" />
            {loadingMore
              ? "Cargando movimientos anteriores…"
              : `Cargar más movimientos (${remainingToLoad} restantes)`}
          </button>
          {loadMoreError ? (
            <p role="alert" className="text-xs font-medium text-[#b4432c]">
              {loadMoreError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const selectClass =
  "min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3 text-xs text-[#181816] outline-none focus:border-[#155e4b]";
