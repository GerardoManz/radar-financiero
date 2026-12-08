# Convenciones Financieras

## Dinero

- Unidad canónica: centavo MXN.
- Tipo en TypeScript y Prisma: `bigint` / `BigInt`.
- Entrada decimal: cadena procesada con `decimal.js`.
- Redondeo único: `ROUND_HALF_UP` a dos decimales.
- JSON: cadena entera de centavos, por ejemplo `"100001"` para `$1,000.01`.
- Presentación: dos decimales y moneda explícita.

## MSI

El principal se divide por cociente entero. Los centavos residuales se asignan uno por uno a las primeras cuotas. Así, `100001 / 3` produce `33334`, `33334`, `33333` y siempre reconcilia exactamente.

La compra reconoce todo el consumo y toda la deuda en la fecha de compra. Las cuotas son calendario, no nuevos gastos. Un pago posterior produce salida de efectivo y reduce deuda.

## Signos

`FinancialOperation.amountMinor` es positivo y su tipo aporta semántica. `AccountMovement.amountMinor` es firmado:

| Movimiento | Signo |
| --- | --- |
| `CASH_IN`, `TRANSFER_IN`, `CREDIT_PAYMENT`, `REFUND` | Positivo |
| `CASH_OUT`, `TRANSFER_OUT`, `CREDIT_CHARGE` | Negativo |
| `ADJUSTMENT`, `OPENING_BALANCE` | Positivo o negativo |

Todo movimiento debe ser distinto de cero. Una transferencia publicada contiene exactamente una salida y una entrada balanceadas entre cuentas distintas. Un pago de tarjeta publicado contiene exactamente una salida de efectivo y una reducción de deuda balanceadas.

## Tiempo

Zona inicial: `America/Mexico_City`. Los instantes son UTC. Fechas de vencimiento son civiles. Los meses se filtran con límites semiabiertos para impedir doble inclusión en medianoche o cambio de mes.

## Cuentas

Una cuenta nunca se elimina. `AccountStatus` distingue `ACTIVE` de `ARCHIVED`: archivar conserva saldos, movimientos y auditoría, y bloquea nuevas operaciones y ediciones. Una cuenta ajena responde `NOT_FOUND`, una archivada responde `ARCHIVED` y un segundo archivado responde `ALREADY_ARCHIVED`; esos tres casos nunca se confunden.

Solo se editan alias, institución y últimos cuatro. El saldo inicial es histórico y no se modifica. Cambiar el tipo se permite únicamente sin movimientos, pagos, suscripciones ni planes asociados; al salir de `CREDIT_CARD` se elimina su configuración y al entrar se exige configuración completa. Toda mutación es idempotente y deja un `AuditEvent`.

## Reversos, Anulaciones Y Reemplazos

Las operaciones publicadas (`POSTED`) son inmutables: nunca se sobreescriben ni se borran. Corregir una operación publicada exige crear una operación `REVERSAL` vinculada mediante `sourceOperationId` y marcar la original como `REVERSED`. El reverso reproduce la fecha civil y el importe positivo de la operación original, e invierte todos sus movimientos como una sola unidad atómica:

| Movimiento original | Movimiento del reverso |
| --- | --- |
| `CASH_IN` | `CASH_OUT` (signo opuesto) |
| `CASH_OUT` | `CASH_IN` (signo opuesto) |
| `TRANSFER_IN` | `TRANSFER_OUT` (signo opuesto) |
| `TRANSFER_OUT` | `TRANSFER_IN` (signo opuesto) |
| `CREDIT_PAYMENT` | `CREDIT_CHARGE` (signo opuesto) |
| `CREDIT_CHARGE` | `CREDIT_PAYMENT` (signo opuesto) |
| `REFUND` | `CREDIT_CHARGE` en tarjeta o `CASH_OUT` en cuenta no crediticia |
| `ADJUSTMENT`, `OPENING_BALANCE` | Mismo tipo con signo opuesto |

Reglas de ciclo de vida:

- Una transferencia o pago de tarjeta se revierte completo; sus movimientos opuestos siguen sumando cero.
- Un `REVERSAL` no puede revertirse ni anularse.
- Solo una operación `PENDING` puede pasar a `VOIDED`; una operación `POSTED` nunca se anula.
- Una operación `REVERSED` o `POSTED` admite como máximo un reemplazo vinculado por `sourceOperationId`; si está `POSTED`, el reverso y el alta del reemplazo se ejecutan atómicamente en la misma transacción.
- Toda operación incluida en un periodo cerrado (`MonthlyCloseOperation`) está bloqueada contra reverso, anulación y reemplazo.
- Cada transición valida propiedad por usuario, aplica idempotencia y aislamiento `Serializable` (una sola transición ganadora bajo concurrencia) y deja `AuditEvent` (`CREATE` y `UPDATE`).

## Gasto Hormiga

La regla inicial marca como candidato una compra no esencial menor a `15000` centavos. Evalúa el total de compra, nunca cada cuota. La confirmación y explicación se almacenan por separado; la regla no aplica a transferencias, pagos o devoluciones.
