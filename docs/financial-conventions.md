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

| Efecto | Signo |
| --- | --- |
| Entrada a efectivo o banco | Positivo |
| Salida de efectivo o banco | Negativo |
| Cargo a tarjeta | Negativo |
| Pago o devolución a tarjeta | Positivo |

## Tiempo

Zona inicial: `America/Mexico_City`. Los instantes son UTC. Fechas de vencimiento son civiles. Los meses se filtran con límites semiabiertos para impedir doble inclusión en medianoche o cambio de mes.

## Gasto Hormiga

La regla inicial marca como candidato una compra no esencial menor a `15000` centavos. Evalúa el total de compra, nunca cada cuota. La confirmación y explicación se almacenan por separado; la regla no aplica a transferencias, pagos o devoluciones.
