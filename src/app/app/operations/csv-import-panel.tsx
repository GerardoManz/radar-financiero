"use client";

import { AlertTriangle, CheckSquare, FileSpreadsheet, Square, Upload } from "lucide-react";
import { motion } from "motion/react";
import { ChangeEvent, useActionState, useMemo, useState } from "react";

import { initialFormState } from "@/lib/form-state";
import { parseBankCsvPreview } from "@/lib/monthly-close";

import { importCsvOperationsAction } from "./actions";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

const SAMPLE_CSV = [
  "Fecha,Descripción,Cargo,Abono",
  "2026-12-01,Spotify Premium,129.00,",
  "2026-12-02,Café OXXO,78.50,",
  "2026-12-05,Netflix Estándar,249.00,",
  "2026-12-06,ChatGPT Plus,399.00,",
].join("\n");

export function CsvImportPanel({
  requestId,
  accounts,
  existingFingerprints,
}: {
  requestId: string;
  accounts: AccountOption[];
  existingFingerprints: string[];
}) {
  const [state, formAction, isPending] = useActionState(
    importCsvOperationsAction,
    initialFormState,
  );
  const [csvText, setCsvText] = useState("");
  const [accountId, setAccountId] = useState("");
  const [deselected, setDeselected] = useState<Set<number>>(() => new Set());

  const existingSet = useMemo(() => new Set(existingFingerprints), [existingFingerprints]);
  const preview = useMemo(() => parseBankCsvPreview(csvText, existingSet), [csvText, existingSet]);

  const selectedAccount = accounts.find((account) => account.id === accountId);

  const selectedRows = useMemo(
    () =>
      preview.rows.filter((row) => {
        if (deselected.has(row.rowIndex)) return false;
        if (row.possibleDuplicate && !deselected.has(-row.rowIndex)) return false;
        if (selectedAccount?.type === "CREDIT_CARD" && row.type === "INCOME") return false;
        return true;
      }),
    [preview.rows, deselected, selectedAccount],
  );

  function isRowSelected(rowIndex: number, isDuplicate: boolean): boolean {
    if (isDuplicate) return deselected.has(-rowIndex);
    return !deselected.has(rowIndex);
  }

  function toggleRow(rowIndex: number, isDuplicate: boolean) {
    setDeselected((prev) => {
      const next = new Set(prev);
      const key = isDuplicate ? -rowIndex : rowIndex;
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result);
        setDeselected(new Set());
      }
    };
    reader.readAsText(file, "utf-8");
  }

  const serializedPayload = JSON.stringify(
    selectedRows.map((row) => ({
      type: row.type,
      concept: row.concept,
      amount: row.amount,
      civilDate: row.civilDate,
    })),
  );

  return (
    <form action={formAction} className="rounded-[2rem] border border-emerald-400/20 bg-emerald-400/[0.04] p-5 sm:p-7">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="rowsJson" value={serializedPayload} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
            <FileSpreadsheet aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Cero credenciales bancarias
            </p>
            <h2 className="mt-1 text-xl font-semibold text-white">Importador CSV con vista previa</h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setCsvText(SAMPLE_CSV);
            setDeselected(new Set());
          }}
          className="min-h-9 rounded-xl border border-white/15 bg-black/25 px-3 text-xs font-medium text-zinc-200 hover:bg-white/10"
        >
          Cargar ejemplo CSV
        </button>
      </div>

      <p className="mt-3 text-xs leading-5 text-zinc-400">
        Sube o pega un CSV de tu banco (`Fecha,Descripción,Cargo,Abono` o `Fecha,Concepto,Monto`). Detectamos duplicados automáticamente antes de guardar en lote atómico.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-zinc-300">
          Cuenta destino
          <select
            name="accountId"
            required
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm text-white outline-none focus:border-emerald-400/60"
          >
            <option value="" disabled>Selecciona una cuenta activa</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-zinc-300">
          Archivo CSV (opcional)
          <span className="mt-1.5 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-black/25 px-3 text-xs font-medium text-zinc-200 hover:border-emerald-400/50">
            <Upload aria-hidden="true" className="size-4 text-emerald-300" />
            Seleccionar .csv desde equipo o celular
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="sr-only" />
          </span>
        </label>
      </div>

      <label className="mt-4 block text-xs font-medium text-zinc-300">
        Contenido CSV (puedes pegar filas directamente)
        <textarea
          rows={4}
          value={csvText}
          onChange={(event) => {
            setCsvText(event.target.value);
            setDeselected(new Set());
          }}
          placeholder={"Fecha,Descripción,Cargo,Abono\n2026-12-01,Spotify Premium,129.00,"}
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-xs text-white outline-none placeholder:text-zinc-500 focus:border-emerald-400/60"
        />
      </label>

      {preview.rows.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
            <span>
              Vista previa: <strong>{selectedRows.length}</strong> de {preview.rows.length} movimientos seleccionados
            </span>
            {preview.skippedLines > 0 ? (
              <span className="text-zinc-500">{preview.skippedLines} líneas omitidas</span>
            ) : null}
          </div>

          <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-2xl border border-white/10 bg-black/25 p-2.5">
            {preview.rows.map((row) => {
              const checked = isRowSelected(row.rowIndex, row.possibleDuplicate);
              const blockedIncomeOnCard = selectedAccount?.type === "CREDIT_CARD" && row.type === "INCOME";
              return (
                <button
                  key={row.rowIndex}
                  type="button"
                  disabled={blockedIncomeOnCard}
                  onClick={() => toggleRow(row.rowIndex, row.possibleDuplicate)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-xs transition ${
                    blockedIncomeOnCard
                      ? "cursor-not-allowed border-white/5 bg-black/20 opacity-45"
                      : checked
                        ? "border-emerald-400/30 bg-emerald-400/[0.08]"
                        : "border-white/5 bg-black/15 opacity-60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {checked && !blockedIncomeOnCard ? (
                      <CheckSquare aria-hidden="true" className="size-4 shrink-0 text-emerald-300" />
                    ) : (
                      <Square aria-hidden="true" className="size-4 shrink-0 text-zinc-500" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{row.concept}</p>
                      <p className="text-[11px] text-zinc-400">
                        {row.civilDate} · {row.type === "INCOME" ? "Ingreso" : "Compra"}
                        {row.possibleDuplicate ? " · Posible duplicado" : ""}
                        {blockedIncomeOnCard ? " · Ingreso no válido en tarjeta" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {row.possibleDuplicate ? (
                      <AlertTriangle aria-hidden="true" className="size-3.5 text-amber-300" />
                    ) : null}
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {row.type === "INCOME" ? "+" : "−"}{row.amountFormatted}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {state.message ? <p role="alert" className="mt-4 text-xs text-amber-200">{state.message}</p> : null}

      <motion.button
        type="submit"
        disabled={isPending || !accountId || selectedRows.length === 0}
        whileTap={{ scale: 0.97 }}
        className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
      >
        <Upload aria-hidden="true" className="size-4" />
        {isPending ? "Importando lote…" : `Importar ${selectedRows.length} movimientos`}
      </motion.button>
    </form>
  );
}
