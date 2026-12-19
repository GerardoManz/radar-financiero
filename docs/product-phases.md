# Fases Del Producto

Las fases son límites de alcance. Distinguimos explícitamente entre lo **implementado y verificado en código/PostgreSQL/CI** y lo **operativo externo de despliegue**. La versión **`1.0.0`** marca el cierre técnico completo para **uso personal** (local o HTTPS propio).

## Fase 1: Fundación Auditable — Implementada y verificada en CI

- PostgreSQL 18 y Prisma 7 (`@prisma/adapter-pg`) con 8 migraciones reproducibles (incluyendo `RateLimit` persistido para Better Auth).
- Dinero exacto (`BigInt` en centavos MXN), `decimal.js` (`ROUND_HALF_UP`), fechas civiles y contratos JSON definidos.
- Identidad base con Better Auth y registro cerrado por defecto (`ALLOW_SIGN_UP="false"`).
- Propiedad multiusuario e integridad relacional en profundidad.
- Seed demo aislado, determinista, fail-closed (`FIN-09`) y conciliado (`demo-user-radar-financiero`).
- Endpoint de salud operativo (`GET /api/health`, `OPS-02`) sin exposición de secretos.

## Fase 2: Captura Financiera Segura — Implementada y verificada en CI

- **Implementado y verificado (`db:verify`, `db:verify:accounts`, `db:verify:operations`, `test:integration`):**
  - Sesión obligatoria y autorización cercana a cada consulta (`requireCurrentUser`).
  - CRUD de cuentas (con 15 bancos mexicanos, tarjetas de crédito y vista 3D) y operaciones mediante DTO y Zod.
  - Servicios transaccionales serializables con idempotencia canonicalizada (`FIN-04`) y auditoría para ingresos, compras auto-clasificadas, desgloses de ticket (`PurchaseSplit`), transferencias, pagos de tarjeta con aplicación FIFO a MSI (`PaymentApplication`), compras MSI, devoluciones parciales/totales (`Refund`), reversos completos de pagos/MSI/devoluciones (`FIN-01`, `FIN-02`, `FIN-06`), anulaciones y reemplazos atómicos.
  - Escáner OCR local de tickets en navegador (`tesseract.js`) sin envío de imágenes a terceros.
- **Hardening SQL publicado y verificado (`FIN-03`, `FIN-05`, `FIN-07`):**
  - *Constraint triggers* diferidos (`DEFERRABLE INITIALLY DEFERRED`) reconcilian al commit movimientos, tipos de cuenta, monedas, detalles obligatorios, splits, cuotas MSI, aplicaciones de pago, capacidad de devolución e intervalos no solapados `[effectiveFrom, effectiveTo)` de `SubscriptionPrice`.

## Fase 3: Lectura, Radar Y Planeación — Implementada y verificada

- **Implementado y verificado en código, PostgreSQL y build de producción:**
  - Layout privado compartido (`src/app/app/layout.tsx`, `ARC-02`) con navegación persistente y onboarding sin escrituras repetidas (`ARC-03`).
  - Dashboard separado por consumo, flujo de efectivo y deuda (`/app`), con Modo Privacidad semántico (`data-private-money="true"`, `UX-01`).
  - Suscripciones y servicios fijos en las 7 frecuencias mexicanas (`Semanal`, `Quincenal`, `Mensual`, `Bimestral`, `Trimestral`, `Semestral`, `Anual`) con registro de pago en 1 clic idempotente y avance automático de fecha.
  - Analítica (`/app/analytics`) en 4 pestañas separadas (`Gráficas`, `Pronóstico y cortes`, `Simulador`, `Metas y cierre`) con gráficas dinámicas ECharts, tablas semánticas accesibles (`A11Y-02`), Curva de Oxígeno, Semáforo de Corte, Metas, Presupuestos conectados con gasto real neto y alertas `80%`/`100%`, Cierres Mensuales con bloqueo e Importador CSV.
  - Explorador de operaciones separado en `Vigentes` y `Canceladas y reversos`, filtros combinables, paginación desde servidor (`DATA-01`) y captura relámpago accesible (`A11Y-01`).
  - Soporte bilingüe instantáneo centrado en México (`es-MX` / `en-MX`) conservando MXN, bancos mexicanos, MSI y zona horaria real (`ARC-01`).
  - Suite E2E HTTP/SSR sobre build de producción (`npm run test:e2e:http`) verificando `/api/health`, headers de seguridad, redirecciones sin sesión, flujo autenticado de las 5 rutas privadas y `/api/export`.

## Fase 4: Proyección Y Portabilidad — Release v1.0.0 listo para uso personal

- **Implementado y verificado en código, PostgreSQL y E2E HTTP:**
  - Rate limiting distribuido en PostgreSQL (`SEC-02`, modelo `RateLimit` + `storage: "database"`).
  - Exportaciones en streaming JSON y CSV (`/api/export`, `API-01`) con lotes de 500 filas, tope de 10,000 operaciones y cabeceras `x-export-limit` / `x-export-truncated`.
  - Validación fail-closed de TLS en producción (`SEC-05`, `src/lib/db-config.ts`) y runbook operativo (`OPS-03`, `docs/operations-runbook.md`).
  - Headers de seguridad y CSP (`SEC-03`) en `next.config.ts` y endpoint `/api/health` con versión `1.0.0`.
  - PWA con `manifest.webmanifest`, Service Worker conservador (`public/sw.js`), página offline (`public/offline.html`) y cola offline idempotente aislada por propietario (`SEC-01`) con limpieza al cerrar sesión.
  - Cobertura bilingüe completa (`es-MX` / `en-MX`) en landing, navegación, cuentas, operaciones, formularios, radar, tutoriales y gráficas ECharts.
  - Guía de despliegue HTTPS y empaquetado Android TWA/APK (`docs/deployment-and-mobile.md`) + plantilla `public/.well-known/assetlinks.json.example`.
- **Operación externa al publicar en servidor HTTPS (depende de tu hosting):**
  - Configurar dominio HTTPS, PostgreSQL administrado con TLS y `ALLOW_SIGN_UP="false"` tras crear tu usuario personal.
  - Programar backups diarios (`pg_dump`) con simulacro de restauración (`pg_restore`) y alerta de monitoreo sobre `/api/health`.
  - Ejecutar auditoría Lighthouse real en HTTPS (y empaquetado TWA/APK si decides distribuirlo como app Android).
