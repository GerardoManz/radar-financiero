# Radar Financiero

Aplicación web de auditoría y gestión de finanzas personales orientada a México. La Fase 1 establece una base PostgreSQL auditable, contratos monetarios exactos, identidad, datos demo reproducibles y una pantalla de salud conectada a datos reales.

## Estado

Fase 1 en desarrollo. No incluye todavía el CRUD financiero, dashboard analítico, simulador ni exportaciones; esos entregables pertenecen a fases posteriores.

## Requisitos

- Node.js 22.14 o posterior dentro de la línea 22.
- npm 10 o posterior.
- PostgreSQL 18 accesible localmente o mediante una URL dedicada.
- Una base y rol exclusivos para la aplicación.

## Inicio Rápido

```bash
npm install
copy .env.example .env
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Abre `http://localhost:3000`. La pantalla inicial consulta PostgreSQL desde un Server Component y muestra conteos del ámbito demo. Ajusta `DATABASE_URL`, `BETTER_AUTH_SECRET` y `DEMO_REFERENCE_DATE` en `.env`; este archivo está ignorado por Git.

El registro público está cerrado por defecto. Activa `ALLOW_SIGN_UP="true"` únicamente cuando exista un flujo de alta con verificación y controles antiabuso.

## Comandos

| Comando | Responsabilidad |
| --- | --- |
| `npm run dev` | Servidor de desarrollo Next.js |
| `npm run build` | Compilación de producción |
| `npm run lint` | Reglas ESLint |
| `npm run typecheck` | TypeScript estricto sin emitir archivos |
| `npm test` | Pruebas unitarias deterministas |
| `npm run db:generate` | Genera Prisma Client |
| `npm run db:local:start` | Inicia la instancia local aislada en Windows |
| `npm run db:local:stop` | Detiene la instancia local aislada en Windows |
| `npm run db:local:status` | Consulta el estado de la instancia local |
| `npm run db:migrate` | Crea y aplica migraciones de desarrollo |
| `npm run db:seed` | Reconstruye únicamente el ámbito demo |
| `npm run db:verify` | Concilia operaciones, MSI, desgloses y transferencias |
| `npm run db:verify:accounts` | Verifica creación idempotente de cuenta y tarjeta |
| `npm run db:verify:operations` | Verifica ingresos, compras, propiedad e idempotencia |
| `npm run user:bootstrap` | Crea una única cuenta propietaria con contraseña oculta |

## Datos Demo

El seed usa el usuario reservado `demo@radar-financiero.local`. Reconstruye solamente ese ámbito dentro de una transacción, por lo que no elimina usuarios ni datos personales. `DEMO_REFERENCE_DATE` fija la fecha de referencia y hace reproducibles los tres meses generados.

Incluye 120 operaciones, cinco cuentas, dos tarjetas, ingresos, efectivo, compras, gastos hormiga, suscripciones, compras MSI, centavos residuales, devolución parcial, transferencia, pago de tarjeta y compra desglosada.

La instalación de desarrollo de Windows puede usar un clúster PostgreSQL 18 aislado en `.local/postgres-data` y el puerto `5433`. Ese directorio, sus logs y las credenciales de `.env` no se versionan. El servidor PostgreSQL del sistema en `5432` permanece independiente.

Después del seed, `npm run user:bootstrap` crea la primera cuenta real mediante Better Auth. El comando se cancela si ya existe un usuario distinto del demo y no habilita el registro público. La ruta `/app` exige una sesión válida y obtiene el propietario exclusivamente desde la cookie de sesión.

El módulo `/app/accounts` lista únicamente las cuentas del propietario autenticado. Las altas validan transporte con Zod, convierten dinero en el dominio y crean cuenta, configuración de tarjeta e idempotencia dentro de una transacción serializable.

El módulo `/app/operations` captura ingresos, compras, transferencias propias y pagos de tarjeta. Cada compra o ingreso crea exactamente un movimiento conciliado; una compra con tarjeta reconoce deuda y consumo, pero no salida de efectivo. Transferencias y pagos generan movimientos opuestos: el pago reduce efectivo y deuda sin reconocer consumo de nuevo. Las devoluciones permanecen separadas.

## Contratos Fundamentales

- Los importes canónicos son `BigInt` en centavos MXN.
- El contrato JSON de centavos es una cadena entera, nunca `number`.
- Las entradas decimales se convierten con `decimal.js` y `ROUND_HALF_UP`.
- Los residuos MSI se asignan, un centavo por cuota, desde las primeras cuotas.
- Los instantes se guardan en UTC; vencimientos y otras fechas civiles usan PostgreSQL `date`.
- Los periodos temporales son intervalos semiabiertos `[inicio, fin)` en `America/Mexico_City`.
- Compra, salida de efectivo y reducción de deuda son hechos distintos.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Decisiones técnicas](docs/decisions.md)
- [Diccionario de datos](docs/data-dictionary.md)
- [Convenciones financieras](docs/financial-conventions.md)
- [Fases del producto](docs/product-phases.md)
- [Control de versiones](docs/version-control.md)
- [Reglas para agentes](AGENTS.md)

## Seguridad

No se almacenan PAN completo, CVV ni credenciales bancarias. Las tarjetas admiten institución, alias y últimos cuatro dígitos. Toda futura lectura o escritura privada deberá derivar el usuario desde una sesión validada, nunca desde un `userId` enviado por el cliente.

Las relaciones financieras incluyen propiedad explícita y restricciones compuestas en PostgreSQL para impedir referencias entre usuarios. Estas restricciones complementan, pero no sustituyen, la autorización por sesión de cada caso de uso.

No ejecutes el seed contra un usuario real ni reutilices el usuario administrador de PostgreSQL como `DATABASE_URL` de la aplicación.
