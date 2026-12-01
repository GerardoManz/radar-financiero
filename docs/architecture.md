# Arquitectura

## Capas

1. `src/app`: rutas, composición de Server Components y endpoints de autenticación.
2. `src/data`: consultas de lectura orientadas a casos de uso; solo servidor.
3. `src/lib`: contratos de dinero, tiempo, autenticación y conexión a datos.
4. `prisma`: esquema, migraciones y seed demo transaccional.
5. PostgreSQL: integridad relacional, unicidad, fechas civiles y persistencia.

La interfaz no calcula reglas financieras. Las funciones de dominio aceptan y devuelven valores exactos, por lo que pueden probarse sin React ni HTTP.

Las mutaciones llegan por Server Actions que vuelven a autenticar, validan forma con Zod y delegan reglas a funciones puras. La persistencia relacionada usa transacciones serializables y registros de idempotencia; ninguna acción acepta `userId` del navegador.

## Perspectivas

- Consumo reconocido: `FinancialOperation(PURCHASE)` menos devoluciones vinculadas.
- Flujo de efectivo: suma de `AccountMovement` en cuentas de efectivo, cheques y ahorro.
- Deuda: cargos, pagos y devoluciones en cuentas de crédito, además del principal y calendario MSI.

Una operación agrupa hechos relacionados; sus movimientos explican el efecto por cuenta. `PurchaseDetail` agrega clasificación multidimensional sin convertir plataforma, necesidad, recurrencia y financiamiento en un único enum.

## Identidad

Better Auth usa `User`, `Session`, `Account` y `Verification`. Las cuentas financieras usan el nombre explícito `FinancialAccount`. El usuario demo está aislado por un identificador y correo reservados.

Las rutas privadas llaman a una DAL `server-only` que lee la sesión desde `headers()` y devuelve un DTO mínimo sin token. Cada consulta financiera recibe exclusivamente el identificador derivado de esa sesión. El primer propietario se crea mediante un bootstrap local de una sola ejecución; el registro HTTP permanece cerrado por defecto.

## Trazabilidad

`FinancialOperation` conserva origen, autor y timestamps. `AuditEvent` registra cambios relevantes. Compra, plan, cuota, pago, aplicación y devolución se enlazan por llaves foráneas. `MonthlyCloseOperation` conserva snapshots para evitar que una corrección reescriba silenciosamente un cierre.

## Distribución Móvil

La aplicación mantiene una sola interfaz responsive en Next.js. El primer destino móvil es una PWA instalable; el APK se generará como Trusted Web Activity cuando exista un origen HTTPS estable y verificable mediante Digital Asset Links.

PostgreSQL, Prisma y secretos permanecen exclusivamente en el servidor. El APK no contiene credenciales de base de datos ni ejecuta Prisma localmente. Si en el futuro se requieren capacidades nativas que una PWA no pueda cubrir, se evaluará un cliente móvil separado sobre contratos HTTP versionados, sin mover reglas financieras a la interfaz.
