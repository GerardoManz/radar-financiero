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
    <form
      action={formAction}
      className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="rowsJson" value={serializedPayload} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-[#eaf3ef] text-[#155e4b]">
            <FileSpreadsheet aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#181816]">Importar archivo CSV del banco</h2>
            <p className="text-xs text-[#5e5b52]">Sin contraseñas bancarias · detecta duplicados antes de guardar.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setCsvText(SAMPLE_CSV);
            setDeselected(new Set());
          }}
          className="min-h-9 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-3 text-xs font-medium text-[#181816] hover:bg-[#eae6dc]"
        >
          Cargar ejemplo CSV
        </button>
      </div>

      <p className="mt-3 text-xs leading-5 text-[#5e5b52]">
        Sube o pega un CSV de tu estado de cuenta (`Fecha,Descripción,Cargo,Abono` o `Fecha,Concepto,Monto`).
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-[#181816]">
          Cuenta destino
          <select
            name="accountId"
            required
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none focus:border-[#155e4b]"
          >
            <option value="" disabled>Selecciona una cuenta activa</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-[#181816]">
          Archivo CSV (opcional)
          <span className="mt-1.5 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] px-3 text-xs font-medium text-[#181816] hover:border-[#155e4b]">
            <Upload aria-hidden="true" className="size-4 text-[#155e4b]" />
            Seleccionar .csv desde equipo o celular
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="sr-only" />
          </span>
        </label>
      </div>

      <label className="mt-4 block text-xs font-semibold text-[#181816]">
        Contenido CSV (puedes pegar filas directamente)
        <textarea
          rows={4}
          value={csvText}
          onChange={(event) => {
            setCsvText(event.target.value);
            setDeselected(new Set());
          }}
          placeholder={"Fecha,Descripción,Cargo,Abono\n2026-12-01,Spotify Premium,129.00,"}
          className="mt-1.5 w-full rounded-xl border border-[#d3cec2] bg-white p-3 font-mono text-xs text-[#181816] outline-none placeholder:text-[#858074] focus:border-[#155e4b]"
        />
      </label>

      {preview.rows.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5e5b52]">
            <span>
              Vista previa: <strong className="text-[#181816]">{selectedRows.length}</strong> de {preview.rows.length} movimientos seleccionados
            </span>
            {preview.skippedLines > 0 ? (
              <span className="text-[#858074]">{preview.skippedLines} líneas omitidas</span>
            ) : null}
          </div>

          <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-2.5">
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
                      ? "cursor-not-allowed border-[#e5e1d8] bg-white/50 opacity-50"
                      : checked
                        ? "border-[#155e4b]/35 bg-white"
                        : "border-[#e5e1d8] bg-[#f7f6f2] opacity-65"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {checked && !blockedIncomeOnCard ? (
                      <CheckSquare aria-hidden="true" className="size-4 shrink-0 text-[#155e4b]" />
                    ) : (
                      <Square aria-hidden="true" className="size-4 shrink-0 text-[#858074]" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#181816]">{row.concept}</p>
                      <p className="text-[11px] text-[#5e5b52]">
                        {row.civilDate} · {row.type === "INCOME" ? "Ingreso" : "Compra"}
                        {row.possibleDuplicate ? " · Posible duplicado" : ""}
                        {blockedIncomeOnCard ? " · Ingreso no válido en tarjeta" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {row.possibleDuplicate ? (
                      <AlertTriangle aria-hidden="true" className="size-3.5 text-[#9a6700]" />
                    ) : null}
                    <span data-private-money="true" className="font-mono font-semibold tabular-nums text-[#181816]">
                      {row.type === "INCOME" ? "+" : "−"}{row.amountFormatted}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {state.message ? <p role="alert" className="mt-4 text-xs font-medium text-[#b4432c]">{state.message}</p> : null}

      <motion.button
        type="submit"
        disabled={isPending || !accountId || selectedRows.length === 0}
        whileTap={{ scale: 0.98 }}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
      >
        <Upload aria-hidden="true" className="size-4" />
        {isPending ? "Importando lote…" : `Importar ${selectedRows.length} movimientos`}
      </motion.button>
    </form>
  );
}
