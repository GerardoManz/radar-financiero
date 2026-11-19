# Diccionario De Datos

## Identidad

| Entidad | Responsabilidad |
| --- | --- |
| `User` | Propietario de todos los registros privados |
| `Session` | Sesión de Better Auth |
| `Account` | Cuenta de proveedor de identidad; no es financiera |
| `Verification` | Tokens temporales de verificación |
| `UserSettings` | Zona, moneda funcional y umbral hormiga |

## Núcleo Financiero

| Entidad | Responsabilidad |
| --- | --- |
| `FinancialAccount` | Efectivo, banco, ahorro, tarjeta o inversión |
| `CreditCardConfig` | Corte, vencimiento y límite sin datos sensibles |
| `FinancialOperation` | Hecho de negocio tipado, fechado y trazable |
| `AccountMovement` | Efecto firmado de una operación sobre una cuenta |
| `PurchaseDetail` | Dimensiones independientes de una compra |
| `PurchaseSplit` | Distribución exacta de una compra |
| `Category` / `Subcategory` | Taxonomía macro y micro normalizada |
| `Merchant` | Comercio o plataforma independiente de necesidad |
| `Tag` / `OperationTag` | Clasificación flexible muchos-a-muchos |

## Compromisos

| Entidad | Responsabilidad |
| --- | --- |
| `InstallmentPlan` | Principal MSI y política de distribución |
| `Installment` | Cuota única por número y plan |
| `Payment` | Pago real vinculado a su operación |
| `PaymentApplication` | Aplicación parcial o total a una cuota |
| `Refund` | Devolución vinculada a compra y operación real |
| `Subscription` | Contrato recurrente y próximo cargo |
| `SubscriptionOccurrence` | Previsión o cargo por periodo, sin duplicados |
| `SubscriptionPrice` | Historial de cambios de precio |

## Planeación Y Auditoría

| Entidad | Responsabilidad |
| --- | --- |
| `Budget` | Límite por periodo y clasificación |
| `Goal` | Objetivo y aportación acumulada |
| `MonthlyClose` | Snapshot versionado del periodo |
| `MonthlyCloseOperation` | Operaciones y valores preservados del cierre |
| `AuditEvent` | Historial aplicativo de cambios relevantes |
| `IdempotencyRecord` | Coordinación de reintentos por usuario y alcance |
| `DemoSeedRun` | Fecha, conteo y totales verificables del seed |

Las restricciones únicas impiden repetir cuotas, ocurrencias, versiones de cierre y claves de idempotencia. Las llaves compuestas impiden enlazar filas de propietarios diferentes. `scripts/verify-database.ts` reconcilia de forma independiente el seed demo; las futuras mutaciones deberán aplicar las mismas invariantes dentro de transacciones de dominio. Las migraciones añaden restricciones de signos y rangos que Prisma no expresa directamente.
