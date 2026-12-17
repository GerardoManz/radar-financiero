# Runbook Operativo — Radar Financiero (`OPS-02` / `OPS-03` / `SEC-05`)

Este documento define los procedimientos mínimos de operación, monitoreo, respaldos, restauración y rollback antes de habilitar usuarios reales en HTTPS público.

## 1. Requisitos de Producción

- **PostgreSQL 18 con TLS obligatorio (`SEC-05`):** cualquier `DATABASE_URL` remota en `NODE_ENV=production` exige `sslmode=require`, `verify-ca` o `verify-full` (validado en `src/lib/db-config.ts`).
- **Rate limiting distribuido (`SEC-02`):** Better Auth utiliza `storage: "database"` sobre la tabla `"RateLimit"`, por lo que los límites de login y registro sobreviven reinicios y múltiples réplicas.
- **Registro público controlado:** mantener `ALLOW_SIGN_UP="false"` salvo ventana autorizada de alta pública.

## 2. Monitoreo y Alertas (`OPS-02`)

- **Endpoint:** `GET /api/health` (`Cache-Control: no-store`, sin secretos ni datos de usuario).
- **Respuesta sana (`200 OK`):** `{ "status": "ok", "database": "up", "latencyMs": <n>, "timestamp": "<iso>" }`.
- **Respuesta degradada (`503 Service Unavailable`):** `{ "status": "degraded", "database": "down", "timestamp": "<iso>" }`.
- **Reglas de alerta recomendadas:**
  - **Crítica:** 2 fallos consecutivos (`status !== 200`) en intervalos de 60 s.
  - **Advertencia:** `latencyMs > 1500` sostenido por 5 minutos.

## 3. Respaldos y Simulacro de Restauración (`OPS-03`)

- **Política recomendada:** snapshots diarios automáticos + PITR (*Point-in-Time Recovery*) con retención mínima de 14 días en el proveedor PostgreSQL.
- **Respaldo lógico manual (antes de migraciones mayores):**
  ```bash
  pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" > backup-YYYYMMDD.dump
  ```
- **Simulacro trimestral de restauración (en base desechable, nunca en producción):**
  1. Crear base temporal limpia y restaurar `pg_restore --clean --if-exists --no-owner --dbname="$RESTORE_DATABASE_URL" backup-YYYYMMDD.dump`.
  2. Ejecutar `DATABASE_URL="$RESTORE_DATABASE_URL" npm run db:migrate:deploy`.
  3. Validar integridad contable con `DATABASE_URL="$RESTORE_DATABASE_URL" npm run db:verify` (si el entorno contiene el seed demo) o consultas de reconciliación de sumas de movimientos.
  4. Registrar fecha, duración (RTO) y resultado del simulacro.

## 4. Despliegue Seguro y Rollback

1. Ejecutar en CI antes de promover un release: `db:generate`, `db:migrate:deploy`, `db:verify`, `test:integration`, `auth:verify`, `test`, `lint`, `typecheck`, `build` y `test:e2e:http`.
2. **Migraciones compatibles hacia atrás (*expand-and-contract*):** nunca eliminar columnas activas en el mismo despliegue del código que dejó de leerlas.
3. **Rollback de aplicación:** revertir al artefacto/imagen anterior en la plataforma HTTPS y confirmar `GET /api/health` en `200 OK`. Si una migración dañó datos, restaurar desde PITR/snapshot al instante previo al despliegue.
