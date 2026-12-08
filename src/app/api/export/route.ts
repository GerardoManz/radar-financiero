import { NextResponse } from "next/server";

import { getCurrentUser } from "@/data/session";
import { db } from "@/lib/db";
import { minorToDecimalString, minorToJson } from "@/lib/money";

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

  const [accounts, operations, subscriptions, plans, goals, budgets] = await Promise.all([
    db.financialAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    }),
    db.financialOperation.findMany({
      where: { userId: user.id },
      include: { movements: { include: { account: { select: { name: true } } } } },
      orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }],
    }),
    db.subscription.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    db.installmentPlan.findMany({
      where: { userId: user.id },
      include: { installments: { orderBy: { installmentNo: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
    db.goal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.budget.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);

  if (format === "csv") {
    const header = ["Fecha", "Tipo", "Estado", "Concepto", "Importe_MXN", "Centavos", "Cuentas"];
    const rows = operations.map((op) => [
      op.civilDate.toISOString().slice(0, 10),
      op.type,
      op.status,
      op.concept,
      minorToDecimalString(op.amountMinor),
      minorToJson(op.amountMinor),
      op.movements.map((m) => m.account.name).join(" -> "),
    ]);

    const csv = [header, ...rows]
      .map((line) => line.map(csvCell).join(","))
      .join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="radar-financiero-operaciones.csv"',
        "cache-control": "no-store",
      },
    });
  }

  const payload = {
    schemaVersion: "1.0",
    exportedAt: new Date().toISOString(),
    currency: "MXN",
    unit: "minor_cents_string",
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      status: a.status,
      openingBalanceMinor: minorToJson(a.openingBalanceMinor),
    })),
    operations: operations.map((op) => ({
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

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="radar-financiero-export.json"',
      "cache-control": "no-store",
    },
  });
}
