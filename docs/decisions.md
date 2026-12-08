# Decisiones Técnicas

## ADR-001: PostgreSQL Y Prisma 7

PostgreSQL es el sistema de registro. Prisma aporta tipos, migraciones y transacciones; `@prisma/adapter-pg` es obligatorio en Prisma 7. SQLite no es alternativa automática.

## ADR-002: Centavos Enteros

Todos los importes persistidos usan `BigInt`. El frontend y las APIs recibirán y devolverán cadenas de centavos. Esto evita pérdida de precisión por IEEE-754.

## ADR-003: Fechas Civiles Separadas

Eventos exactos usan `DateTime` UTC. Vencimientos, periodos y fechas sin hora usan `@db.Date`. Los límites mensuales se calculan en la zona del usuario y se consultan como `[inicio, fin)`.

## ADR-004: Operación Y Movimientos

`FinancialOperation` describe el hecho de negocio con importe positivo. `AccountMovement` describe el efecto firmado sobre cada cuenta. Una transferencia tiene dos movimientos que suman cero; un pago de tarjeta tiene salida bancaria y reducción del pasivo.

## ADR-005: Seed Demo Aislado

El seed reconstruye únicamente `demo-user-radar-financiero` dentro de una transacción. La fecha de referencia es configurable. Los identificadores usados como oráculos de escenario son estables; los catálogos internos pueden usar identificadores generados. No existe borrado global.

## ADR-006: Autenticación Mantenida

Better Auth proporciona sesiones y autenticación por correo. Las operaciones financieras futuras deberán obtener el usuario desde `auth.api.getSession` y volver a comprobar propiedad en la capa de datos.

El registro público permanece deshabilitado salvo que `ALLOW_SIGN_UP` sea exactamente `"true"`. Habilitarlo requiere completar verificación de correo, recuperación de cuenta y controles antiabuso.

## ADR-007: Propiedad En Profundidad

Toda fila financiera privada declara propietario directamente cuando necesita autorización independiente. PostgreSQL usa llaves foráneas compuestas para impedir relaciones entre usuarios distintos; Prisma conserva relaciones simples para evitar ambigüedad entre campos compartidos. La capa de datos seguirá validando sesión y propiedad aunque la base también rechace cruces.

## ADR-008: PWA Primero, APK Después

La experiencia móvil reutiliza la aplicación Next.js como PWA responsive. El APK será una Trusted Web Activity vinculada a un despliegue HTTPS mediante Digital Asset Links. Esta ruta mantiene Prisma y secretos en servidor, reduce duplicación y permite evolucionar hacia un cliente nativo separado solo si aparecen requisitos nativos concretos.

## ADR-009: Propietario Sin Registro Público

La primera cuenta real se crea localmente mediante Better Auth y una contraseña capturada sin eco. El comando solo funciona si no existe otro usuario real, crea preferencias financieras por defecto y revierte la cuenta si esa inicialización falla. La aplicación normal mantiene deshabilitado el registro y todas las rutas privadas derivan el propietario desde la sesión.

## ADR-010: Mutaciones Idempotentes Por Propietario

Cada alta relacionada reserva una clave dentro de la misma transacción que sus efectos. El hash se calcula con datos normalizados y centavos serializados como cadenas. Repetir la misma clave y solicitud devuelve el resultado previo; reutilizarla con otros datos se rechaza. La primera aplicación concreta crea cuenta y configuración de tarjeta con aislamiento `Serializable`.

## ADR-011: Captura Básica Por Hecho Y Movimiento

Ingresos y compras se registran como `FinancialOperation` positiva y un movimiento firmado exacto. Un ingreso no puede apuntar a crédito. Una compra bancaria o en efectivo genera salida; una compra con tarjeta genera cargo de deuda y `PurchaseDetail`, sin reconocer salida de efectivo. La cuenta se resuelve por `id + userId` dentro de la misma transacción serializable.

## ADR-012: Transferencias Propias Conservativas

Una transferencia solo admite dos cuentas activas, distintas, no crediticias y del mismo propietario. La operación positiva genera una salida y una entrada por el mismo importe dentro de la transacción idempotente. Las tarjetas quedan reservadas para el flujo explícito de pagos de deuda.

## ADR-013: Pagos Sin Doble Consumo

Un pago de tarjeta exige una cuenta de origen no crediticia y una tarjeta del mismo propietario. Crea `CASH_OUT`, `CREDIT_PAYMENT` y el detalle `Payment` por el mismo importe en una transacción serializable e idempotente. No crea `PurchaseDetail` ni vuelve a reconocer consumo.

## ADR-014: Ciclo De Vida Por Archivado

Las cuentas con historial no se borran: se archivan. `ACTIVE` admite operaciones y edición de metadatos; `ARCHIVED` es de solo lectura y conserva saldos, movimientos y auditoría. La autorización se resuelve por `id + userId` y distingue tres rechazos: cuenta inexistente o ajena (`NOT_FOUND`), cuenta archivada (`ARCHIVED`) y archivado repetido (`ALREADY_ARCHIVED`).

Solo cambian alias, institución y últimos cuatro. El tipo se cambia únicamente cuando no existen movimientos, pagos, suscripciones ni planes; la configuración de tarjeta se crea o elimina junto con el tipo. Archivar y editar comparten clave de idempotencia, aislamiento `Serializable` y un `AuditEvent` por mutación, de modo que una carrera de archivado produce exactamente una transición.

## ADR-015: Inmutabilidad Por Reverso, Anulación Y Reemplazo

Una operación publicada no se edita ni se elimina: se corrige generando una operación `REVERSAL` enlazada mediante `sourceOperationId` que invierte de forma atómica cada uno de sus movimientos con el tipo y signo opuestos, mientras la original pasa a estado `REVERSED`. Transferencias y pagos de tarjeta siempre se revierten como una sola unidad balanceada; un reverso no puede revertirse a su vez.

La anulación (`VOIDED`) se reserva exclusivamente para operaciones `PENDING` que aún no han entrado en saldos. Para corregir una operación publicada o ya revertida, el reemplazo enlaza una única operación sustituta a través de `sourceOperationId`; cuando se invoca sobre una operación `POSTED`, el reverso y la creación del reemplazo ocurren en la misma transacción serializable. Cualquier operación incluida en un `MonthlyCloseOperation` queda bloqueada contra reverso, anulación o reemplazo. Todas las transiciones verifican propiedad por usuario, usan claves de idempotencia con aislamiento `Serializable` y actualización condicional de estado para garantizar un único ganador bajo concurrencia, y registran `AuditEvent` de creación y actualización.

## ADR-016: Auto-clasificación determinista, FIFO en MSI, OCR local y cola offline idempotente

Las compras nuevas se auto-clasifican dentro de la transacción de escritura con un motor determinista (`src/lib/auto-classifier.ts`) que resuelve `Category`, `Merchant` y `isAntExpenseCandidate` contra el umbral configurable de `UserSettings`, evitando compras huérfanas con `classificationPending = true`. Los desgloses de ticket (`PurchaseSplit`) exigen conciliación exacta en centavos `BigInt` con la compra padre, y las devoluciones (`REFUND`) se registran como operaciones independientes vinculadas por `sourceOperationId` validando que el acumulado devuelto nunca supere el importe original.

Cuando un pago de tarjeta (`CARD_PAYMENT`) se crea con `applyToInstallments` activo, el servidor distribuye el monto en orden FIFO (`dueDate asc`, `installmentNo asc`) sobre cuotas MSI abiertas (`SCHEDULED`, `PARTIALLY_PAID`, `OVERDUE`), persistiendo `PaymentApplication` y actualizando `paidMinor` y estado de cada `Installment` dentro de la misma transacción serializable.

El escáner de tickets usa `tesseract.js` 100% en el dispositivo del usuario: ninguna foto ni texto crudo de recibos sale a servidores de terceros; el parser local (`src/lib/ticket-parser.ts`) extrae comercio, total, fecha, líneas de desglose y sugerencia de MSI para revisión humana antes de guardar. Finalmente, el Service Worker (`public/sw.js`) cachea únicamente recursos estáticos públicos y nunca HTML privado ni `/api/*`; las capturas relámpago sin red se encolan en `localStorage` con su `requestId` UUID y se reintentan al recuperar conectividad usando la idempotencia del servidor para impedir duplicados.
