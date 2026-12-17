# Fases Del Producto

Las fases son límites de alcance. Distinguimos explícitamente entre lo **implementado y verificado en código/PostgreSQL/CI** y lo **pendiente de operación en producción HTTPS**. La versión del paquete (`0.1.0`) permanece en línea de pre-release hasta completar la liberación HTTPS pública y sus controles operativos externos.

## Fase 1: Fundación Auditable — Implementada y verificada en CI

- PostgreSQL 18 y Prisma 7 (`@prisma/adapter-pg`) con 7 migraciones reproducibles.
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

## Fase 4: Proyección Y Portabilidad — Base PWA lista; operación HTTPS externa pendiente

- **Implementado en código:**
  - Exportaciones en JSON y CSV (`/api/export`), headers de seguridad y CSP (`SEC-03`) en `next.config.ts`.
  - PWA con `manifest.webmanifest`, Service Worker conservador (`public/sw.js`), página offline (`public/offline.html`) y cola offline idempotente aislada por propietario (`SEC-01`) con limpieza al cerrar sesión.
  - Guía de despliegue HTTPS y empaquetado Android TWA/APK (`docs/deployment-and-mobile.md`) + plantilla `public/.well-known/assetlinks.json.example`.
- **Pendiente antes de producción pública:**
  - Rate limiting distribuido (`SEC-02`), pruebas visuales de navegador completo (Playwright/Lighthouse en HTTPS real), backups/PITR + restore drill (`OPS-03`), streaming de exportaciones masivas (`API-01`), firma de release y autorización independiente para cualquier despliegue o conexión bancaria.
