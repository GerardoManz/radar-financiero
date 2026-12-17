# Fases Del Producto

Las fases son límites de alcance. Distinguimos explícitamente entre lo **implementado y verificado en código/PostgreSQL/CI** y lo **pendiente de verificación en navegador real o despliegue HTTPS de producción**. La versión del paquete (`0.1.0`) permanece en línea de pre-release hasta cerrar la suite de navegador, hardening SQL y controles operativos de producción.

## Fase 1: Fundación Auditable — Implementada y verificada en CI

- PostgreSQL 18 y Prisma 7 (`@prisma/adapter-pg`) con migraciones reproducibles.
- Dinero exacto (`BigInt` en centavos MXN), `decimal.js` (`ROUND_HALF_UP`), fechas civiles y contratos JSON definidos.
- Identidad base con Better Auth y registro cerrado por defecto (`ALLOW_SIGN_UP="false"`).
- Propiedad multiusuario e integridad relacional en profundidad.
- Seed demo aislado, determinista, fail-closed y conciliado (`demo-user-radar-financiero`).
- Pantalla de salud sin exposición de detalles internos.

## Fase 2: Captura Financiera Segura — Implementada y verificada localmente

- **Implementado y verificado (`db:verify:accounts`, `db:verify:operations`, `test:integration`):**
  - Sesión obligatoria y autorización cercana a cada consulta (`requireCurrentUser`).
  - CRUD de cuentas (con tarjetas de crédito y vista 3D) y operaciones mediante DTO y Zod.
  - Servicios transaccionales serializables con idempotencia canonicalizada (incluyendo `splits` y `applyToInstallments`) y auditoría para ingresos, compras auto-clasificadas, desgloses de ticket (`PurchaseSplit`), transferencias, pagos de tarjeta con aplicación FIFO a MSI (`PaymentApplication`), compras MSI, devoluciones parciales/totales (`Refund`), reversos completos de pagos/MSI/devoluciones, anulaciones y reemplazos atómicos.
  - Escáner OCR local de tickets en navegador (`tesseract.js`) sin envío de imágenes a terceros.
- **Hardening SQL implementado y verificado localmente:**
  - *Constraint triggers* diferidos reconcilian agregados de movimientos, splits, cuotas, aplicaciones, devoluciones e intervalos no solapados de `SubscriptionPrice`.
  - Los cambios de precio usan intervalos `[effectiveFrom, effectiveTo)`, no adelantan vigencias futuras y actualizan únicamente ocurrencias proyectadas dentro del intervalo aplicable.
- **Pendiente de cierre para release estable:** publicar el lote y repetir migraciones y verificaciones desde un checkout limpio en CI.

## Fase 3: Lectura, Radar Y Planeación — Implementada (E2E de navegador y accesibilidad de gráficas pendientes)

- **Implementado y verificado localmente y en integración de servicios:**
  - Dashboard separado por consumo, flujo de efectivo y deuda (`/app`), con Modo Privacidad semántico (`data-private-money="true"` sin revelación accidental por hover).
  - Radar de Suscripciones y Gastos Hormiga (`/app/radar`) con 5 pilares cotidianos MX y CRUD real de suscripciones.
  - Analítica (`/app/analytics`) con ECharts (categorías conciliadas con devoluciones), Curva de Oxígeno, Calculadora de Corte, Metas, Presupuestos, Cierres Mensuales con bloqueo e Importador CSV.
  - Explorador de operaciones con filtros combinables y aviso explícito de alcance (últimas 100), además de captura relámpago accesible (`role="dialog"`, Escape, trap/retorno de foco).
  - Ajustes y seguridad (`/app/settings`) con propagación real de `UserSettings.timezone` en operaciones, radar, analítica, pronóstico y captura rápida.
- **Pendiente de cierre para release estable:**
  - Suite E2E real en navegador (Playwright) sobre build de producción, tablas de datos accesibles para gráficas ECharts, paginación en servidor para >100 operaciones y refactor de layout privado compartido.

## Fase 4: Proyección Y Portabilidad — Base PWA lista; despliegue HTTPS y operación pendientes

- **Implementado en código:**
  - Exportaciones en JSON y CSV (`/api/export`), headers de seguridad y CSP en `next.config.ts`.
  - PWA con `manifest.webmanifest`, Service Worker conservador (`public/sw.js`), página offline (`public/offline.html`) y cola offline idempotente aislada por propietario (`ownerScope`) con limpieza al cerrar sesión.
  - Guía de despliegue HTTPS y empaquetado Android TWA/APK (`docs/deployment-and-mobile.md`) + plantilla `public/.well-known/assetlinks.json.example`.
- **Pendiente antes de producción pública:**
  - Rate limiting distribuido, observabilidad/health checks operativos, backups/PITR + restore drill, verificación PWA/Lighthouse en HTTPS real, firma de release y autorización independiente para cualquier despliegue o conexión bancaria.
