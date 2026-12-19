# Radar Financiero (`v1.0.0`)

Aplicación web y PWA bilingüe (`es-MX` / `en-MX`) de auditoría y gestión de finanzas personales orientada a México. Construida con Next.js 16 (App Router + Turbopack), React 19, Prisma 7, PostgreSQL 18, Better Auth (con rate limiting en PostgreSQL), `decimal.js`, ECharts, Motion y `tesseract.js` (OCR 100% local).

## Avance v1.0.0 (Uso Personal)

- **Fase 1–4 completadas en código y verificadas en CI/E2E**: 8 migraciones PostgreSQL reproducibles, *constraint triggers* diferidos, rate limiting distribuido (`RateLimit`), validación fail-closed de TLS productivo, exportación en streaming CSV/JSON (`/api/export`), endpoint operativo (`/api/health`), soporte bilingüe instantáneo `es-MX`/`en-MX` y configuración de despliegue automático (`vercel.json`).

## Módulos Principales

- **`/app` (Resumen)**: Vista separada de liquidez (flujo de efectivo), consumo y deuda en tarjetas, alertas de presupuesto, Modo Privacidad, guía interactiva y accesos rápidos.
- **`/app/accounts` (Cartera, Bancos, Tarjetas y Fijos)**: 15 bancos mexicanos con logos, tarjetas de crédito con vista previa 3D, compras MSI y suscripciones/servicios fijos en 7 frecuencias mexicanas (`Semanal`, `Quincenal`, `Mensual`, `Bimestral`, `Trimestral`, `Semestral`, `Anual`) con pago en 1 clic.
- **`/app/operations` (Actividad y Escáner OCR)**: Captura idempotente de compras (auto-clasificadas con desglose de tickets), ingresos, transferencias propias, pagos de tarjeta con aplicación FIFO automática a cuotas MSI, planes MSI, devoluciones parciales/totales, reversos/reemplazos, historial paginado separado en vigentes/canceladas, catálogo de 20 gastos hormiga MX y escáner OCR local de tickets con cámara.
- **`/app/analytics` (Análisis y Planeación)**: 4 pestañas separadas (`Gráficas`, `Pronóstico y cortes`, `Simulador`, `Metas y cierre`) con gráficas dinámicas ECharts y tablas accesibles, Curva de Oxígeno a 6 meses, Semáforo de Fecha de Corte de TDC, Presupuestos conectados al gasto neto real, Metas, Cierres Mensuales, Simulador de ahorro/horas de trabajo, Importador CSV y exportación en streaming JSON/CSV (`/api/export`).
- **`/app/settings` (Ajustes y Seguridad)**: Perfil, idioma instantáneo `es-MX`/`en-MX`, tema claro/oscuro, zona horaria MX, umbral de gasto hormiga, cambio de contraseña, cierre de sesiones en otros dispositivos, estado PWA/cola offline y respaldos.
- **Captura relámpago (`+`) y PWA Offline**: Botón flotante de guardado directo en 2 segundos con cola offline idempotente aislada por propietario y Service Worker seguro (`public/sw.js`).

## Requisitos

- Node.js 22.14 o posterior dentro de la línea 22.
- npm 10 o posterior.
- PostgreSQL 18 accesible localmente o mediante una URL dedicada.

## Inicio Rápido

```bash
npm install
copy .env.example .env
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Abre `http://localhost:3000`. Ajusta `DATABASE_URL`, `BETTER_AUTH_SECRET` y `DEMO_REFERENCE_DATE` en `.env` (ignorado por Git). El registro público está cerrado por defecto (`ALLOW_SIGN_UP="false"`).

## Comandos

| Comando | Responsabilidad |
| --- | --- |
| `npm run dev` | Servidor de desarrollo Next.js |
| `npm run build` | Compilación de producción |
| `npm run lint` | Reglas ESLint (incluye React Compiler) |
| `npm run typecheck` | TypeScript estricto sin emitir archivos |
| `npm test` | Pruebas unitarias deterministas (Vitest) |
| `npm run test:integration` | Integración end-to-end de servicios contra PostgreSQL (alias `test:e2e`) |
| `npm run test:e2e:http` | Suite E2E HTTP/SSR/PWA contra build de producción (`/api/health`, headers, rutas, `/api/export`) |
| `npm run db:generate` | Genera Prisma Client |
| `npm run db:local:start` | Inicia la instancia local aislada en Windows (puerto 5433) |
| `npm run db:local:stop` | Detiene la instancia local aislada en Windows |
| `npm run db:local:status` | Consulta el estado de la instancia local |
| `npm run db:migrate:deploy` | Aplica migraciones pendientes |
| `npm run db:seed` | Reconstruye únicamente el usuario demo reservado |
| `npm run db:verify` | Concilia operaciones, MSI, desgloses y transferencias |
| `npm run db:verify:accounts` | Verifica creación idempotente de cuenta y tarjeta |
| `npm run db:verify:operations` | Verifica operaciones, reversos, reemplazos, propiedad e idempotencia |
| `npm run auth:verify` | Verifica aislamiento de sesiones y configuración de autenticación |
| `npm run idempotency:cleanup` | Purga registros de idempotencia expirados |
| `npm run user:bootstrap` | Crea una cuenta propietaria única desde terminal |

## Contratos Fundamentales

- Los importes canónicos son `BigInt` en centavos MXN (nunca convertidos a `number`).
- El contrato JSON de centavos es una cadena entera.
- Las entradas decimales se convierten con `decimal.js` y `ROUND_HALF_UP`.
- Los residuos MSI se asignan un centavo por cuota desde las primeras cuotas; los pagos de tarjeta se aplican FIFO sobre cuotas abiertas.
- Los instantes se guardan en UTC; fechas civiles usan PostgreSQL `date` en la zona horaria MX del usuario.
- Compra, salida de efectivo y reducción de deuda son hechos distintos.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Decisiones técnicas (ADR-001 a ADR-016)](docs/decisions.md)
- [Diccionario de datos](docs/data-dictionary.md)
- [Convenciones financieras](docs/financial-conventions.md)
- [Fases del producto](docs/product-phases.md)
- [Despliegue HTTPS, PWA y APK Android](docs/deployment-and-mobile.md)
- [Runbook operativo (TLS, backups, monitoreo y rollback)](docs/operations-runbook.md)
- [Control de versiones](docs/version-control.md)
- [Reglas para agentes](AGENTS.md)

## Seguridad

No se almacenan PAN completo, CVV ni credenciales bancarias. Toda lectura y escritura privada deriva el propietario exclusivamente desde la sesión validada en servidor y está protegida por llaves compuestas con `userId` en PostgreSQL. El OCR de tickets se ejecuta localmente en el navegador y el Service Worker nunca cachea `/api/*` ni HTML privado.
