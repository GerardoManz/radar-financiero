# Fases Del Producto

Las fases son límites de alcance. Cada entregable se verifica con evidencia real antes de pasar al siguiente bloque.

## Fase 1: Fundación Auditable (Completada)

- PostgreSQL y Prisma 7 (`@prisma/adapter-pg`) con migraciones reproducibles.
- Dinero exacto (`BigInt` en centavos MXN), `decimal.js` (`ROUND_HALF_UP`), fechas civiles y contratos JSON definidos.
- Identidad base con Better Auth y registro cerrado por defecto (`ALLOW_SIGN_UP="false"`).
- Propiedad multiusuario e integridad relacional en profundidad.
- Seed demo aislado, determinista y conciliado (`demo-user-radar-financiero`).
- Pantalla de salud sin exposición de detalles internos.

## Fase 2: Captura Financiera Segura (Completada)

- Sesión obligatoria y autorización cercana a cada consulta (`requireCurrentUser`).
- CRUD de cuentas (con tarjetas de crédito y vista 3D interactiva) y operaciones mediante DTO y Zod.
- Servicios transaccionales serializables con idempotencia y auditoría para ingresos, compras auto-clasificadas, desgloses de ticket (`PurchaseSplit`), transferencias propias, pagos de tarjeta con aplicación FIFO a MSI (`PaymentApplication`), compras MSI, devoluciones parciales/totales (`Refund`), reversos, anulaciones y reemplazos atómicos.
- Escáner OCR local de tickets en navegador (`tesseract.js`) sin envío de imágenes a terceros, con soporte para supermercados, gasolineras, CFE, cines y boletos de eventos.
- Pruebas de aislamiento entre usuarios, concurrencia e idempotencia verificadas contra PostgreSQL.

## Fase 3: Lectura, Radar Y Planeación (Completada)

- Dashboard separado por consumo, flujo de efectivo y deuda (`/app`), con Modo Privacidad.
- Radar de Suscripciones y Gastos Hormiga (`/app/radar`) con 5 pilares cotidianos MX (Música, Streaming, IA, Hormiga, Servicios y Cotidianos), CRUD real de suscripciones con historial de precios y calculadora de Horas de Vida.
- Analítica (`/app/analytics`) con gráficas ECharts, Curva de Oxígeno a 90 días, Calculadora de Fecha de Corte, Metas, Presupuestos, Cierres Mensuales con bloqueo de mutaciones e Importador CSV.
- Explorador de operaciones con búsqueda y filtros combinables (`/app/operations`) y captura relámpago de 2 segundos (`QuickCaptureFab`).
- Ajustes de usuario y seguridad (`/app/settings`): perfil, zona horaria MX, umbral hormiga configurable, cambio de contraseña y revocación de sesiones en otros dispositivos.
- Suite de verificación end-to-end contra PostgreSQL (`npm run test:e2e`).

## Fase 4: Proyección Y Portabilidad (Preparada para Despliegue HTTPS)

- Exportaciones verificables en JSON y CSV (`/api/export`).
- PWA instalable con `manifest.webmanifest`, Service Worker conservador (`public/sw.js`), página offline (`public/offline.html`) y cola offline idempotente para capturas rápidas.
- Guía de despliegue HTTPS y empaquetado Android TWA/APK reproducible (`docs/deployment-and-mobile.md`) + plantilla `public/.well-known/assetlinks.json.example`.
- Cualquier despliegue público, firma de keystore de release o conexión bancaria futura requiere autorización explícita e independiente.
