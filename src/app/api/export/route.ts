import { NextResponse } from "next/server";

import { getCurrentUser } from "@/data/session";
import { db } from "@/lib/db";
import { minorToDecimalString, minorToJson } from "@/lib/money";

const EXPORT_BATCH_SIZE = 500;
const MAX_EXPORT_OPERATIONS = 10_000;
const MAX_AUXILIARY_ROWS = 2_000;

function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "csv" ? "csv" : "json";

  const totalOperations = await db.financialOperation.count({
    where: { userId: user.id },
  });
  const truncated = totalOperations > MAX_EXPORT_OPERATIONS;
  const encoder = new TextEncoder();

  if (format === "csv") {
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          const header = ["Fecha", "Tipo", "Estado", "Concepto", "Importe_MXN", "Centavos", "Cuentas"];
          controller.enqueue(encoder.encode(`${header.map(csvCell).join(",")}\r\n`));

          let exported = 0;
          while (exported < MAX_EXPORT_OPERATIONS) {
            const take = Math.min(EXPORT_BATCH_SIZE, MAX_EXPORT_OPERATIONS - exported);
            const batch = await db.financialOperation.findMany({
              where: { userId: user.id },
              include: { movements: { include: { account: { select: { name: true } } } } },
              orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
              skip: exported,
              take,
            });
            if (batch.length === 0) break;

            const chunk = batch
              .map((op) =>
                [
                  op.civilDate.toISOString().slice(0, 10),
                  op.type,
                  op.status,
                  op.concept,
                  minorToDecimalString(op.amountMinor),
                  minorToJson(op.amountMinor),
                  op.movements.map((m) => m.account.name).join(" -> "),
                ]
                  .map(csvCell)
                  .join(","),
              )
              .join("\r\n");

            controller.enqueue(encoder.encode(`${chunk}\r\n`));
            exported += batch.length;
            if (batch.length < take) break;
          }

          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="radar-financiero-operaciones.csv"',
        "cache-control": "no-store",
        "x-export-limit": String(MAX_EXPORT_OPERATIONS),
        "x-export-truncated": String(truncated),
      },
    });
  }

  const [accounts, subscriptions, plans, goals, budgets] = await Promise.all([
    db.financialAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      take: MAX_AUXILIARY_ROWS,
    }),
    db.subscription.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: MAX_AUXILIARY_ROWS,
    }),
    db.installmentPlan.findMany({
      where: { userId: user.id },
      include: { installments: { orderBy: { installmentNo: "asc" } } },
      orderBy: { createdAt: "desc" },
      take: MAX_AUXILIARY_ROWS,
    }),
    db.goal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: MAX_AUXILIARY_ROWS,
    }),
    db.budget.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: MAX_AUXILIARY_ROWS,
    }),
  ]);

  const staticSections = {
    schemaVersion: "1.1",
    exportedAt: new Date().toISOString(),
    currency: "MXN",
    unit: "minor_cents_string",
    truncated,
    operationLimit: MAX_EXPORT_OPERATIONS,
    totalOperations,
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      status: a.status,
      openingBalanceMinor: minorToJson(a.openingBalanceMinor),
    })),
    subscriptions: subscriptions.map((s) => ({
      id: s.id,
      name: s.name,
      status: s.status,
      frequency: s.frequency,
      amountMinor: minorToJson(s.amountMinor),
      nextChargeDate: s.nextChargeDate.toISOString().slice(0, 10),
    })),
    installmentPlans: plans.map((p) => ({
      id: p.id,
      principalMinor: minorToJson(p.principalMinor),
      installmentCount: p.installmentCount,
      installments: p.installments.map((i) => ({
        installmentNo: i.installmentNo,
        dueDate: i.dueDate.toISOString().slice(0, 10),
        principalMinor: minorToJson(i.principalMinor),
        paidMinor: minorToJson(i.paidMinor),
        status: i.status,
      })),
    })),
    goals: goals.map((g) => ({
      id: g.id,
      name: g.name,
      status: g.status,
      targetMinor: minorToJson(g.targetMinor),
      contributedMinor: minorToJson(g.contributedMinor),
    })),
    budgets: budgets.map((b) => ({
      id: b.id,
      name: b.name,
      period: b.period,
      limitMinor: minorToJson(b.limitMinor),
      startsOn: b.startsOn.toISOString().slice(0, 10),
    })),
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const prefixJson = JSON.stringify(staticSections);
        // Replace closing brace with ,"operations":[ so operations stream in bounded batches.
        controller.enqueue(encoder.encode(`${prefixJson.slice(0, -1)},"operations":[`));

        let exported = 0;
        let firstItem = true;
        while (exported < MAX_EXPORT_OPERATIONS) {
          const take = Math.min(EXPORT_BATCH_SIZE, MAX_EXPORT_OPERATIONS - exported);
          const batch = await db.financialOperation.findMany({
            where: { userId: user.id },
            include: { movements: { include: { account: { select: { name: true } } } } },
            orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
            skip: exported,
            take,
          });
          if (batch.length === 0) break;

          const serialized = batch
            .map((op) =>
              JSON.stringify({
                id: op.id,
                type: op.type,
                status: op.status,
                concept: op.concept,
                civilDate: op.civilDate.toISOString().slice(0, 10),
                amountMinor: minorToJson(op.amountMinor),
                sourceOperationId: op.sourceOperationId,
                movements: op.movements.map((m) => ({
                  accountId: m.accountId,
                  kind: m.kind,
                  amountMinor: minorToJson(m.amountMinor),
                })),
              }),
            )
            .join(",");

          controller.enqueue(encoder.encode(`${firstItem ? "" : ","}${serialized}`));
          firstItem = false;
          exported += batch.length;
          if (batch.length < take) break;
        }

        controller.enqueue(encoder.encode("]}"));
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="radar-financiero-export.json"',
      "cache-control": "no-store",
      "x-export-limit": String(MAX_EXPORT_OPERATIONS),
      "x-export-truncated": String(truncated),
    },
  });
}
