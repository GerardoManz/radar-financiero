<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Radar Financiero

## Alcance Por Fases

- Respeta el plan de cuatro fases de producto.
- No adelantes entregables de una fase sin autorización explícita.
- Conserva evidencia de comandos reales; no inventes resultados.
- No hagas commit, push, despliegue ni conexión bancaria sin autorización.

## Reglas Financieras

- Representa MXN canónicamente como `BigInt` en centavos.
- Serializa centavos como cadenas enteras en JSON.
- Usa `decimal.js` con `ROUND_HALF_UP` para conversiones y cálculos decimales.
- Nunca conviertas importes `BigInt` a `number`.
- Mantén consumo, flujo de efectivo y deuda como perspectivas separadas.
- Un pago de tarjeta reduce efectivo y deuda; no reconoce consumo de nuevo.
- Transferencias propias deben conservar el importe y ejecutarse en transacción.
- Cuotas, recurrencias y operaciones relacionadas requieren idempotencia en servidor y restricciones únicas.

## Datos Y Seguridad

- Toda entidad privada debe pertenecer a un usuario.
- Autoriza por sesión y valida también el propietario de cada relación.
- No confíes en `userId` recibido del cliente.
- No registres importes, conceptos privados, tokens ni secretos en logs.
- No guardes PAN completo, CVV ni credenciales bancarias.
- El seed solo puede modificar el usuario sintético reservado.

## Arquitectura

- Mantén el motor financiero en funciones puras dentro de `src/lib` o un módulo de dominio.
- Mantén Prisma y secretos en módulos `server-only`.
- Prioriza Server Components; crea componentes cliente solo por interacción real.
- Valida transporte y acciones con Zod, pero conserva las reglas financieras fuera de HTTP y React.
- Usa transacciones PostgreSQL para operaciones financieras relacionadas.

## Estado Actual (v1.0.0)

- **Release `v1.0.0` (uso personal)** publicado en `main` con las 4 fases cerradas en código, PostgreSQL y E2E HTTP.
- **Integridad y seguridad**: 8 migraciones PostgreSQL (incluyendo *constraint triggers* diferidos `FIN-03/05/07` y `RateLimit` persistido `SEC-02`), validación fail-closed de TLS en producción (`SEC-05`, `src/lib/db-config.ts`), cola offline aislada por propietario con limpieza al salir (`SEC-01`) y exportación en streaming CSV/JSON con tope acotado (`API-01`).
- **Producto y UX**: 15 bancos mexicanos, 7 frecuencias de suscripción MX con pago en 1 clic, presupuestos conectados al gasto neto real, tutoriales interactivos en-app, soporte bilingüe instantáneo `es-MX`/`en-MX` y endpoint operativo `/api/health`.
- **Despliegue**: `vercel.json` + `postinstall` (`prisma generate`) listos para despliegue automático con PostgreSQL administrado (`docs/operations-runbook.md`, `docs/deployment-and-mobile.md`).

## Verificación

Antes de declarar una fase completa ejecuta, según corresponda:

```bash
npm run db:generate
npm run db:verify
npm run auth:verify
npm test
npm run lint
npm run typecheck
npm run build
npm run test:e2e:http
```
