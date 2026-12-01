# Fases Del Producto

Las fases son límites de alcance. Una fase no comienza hasta que la anterior cumple sus criterios y existe autorización explícita para continuar.

## Fase 1: Fundación Auditable

- PostgreSQL y Prisma con migraciones reproducibles.
- Dinero exacto, fechas civiles y contratos JSON definidos.
- Identidad base y registro cerrado por defecto.
- Propiedad multiusuario e integridad relacional en profundidad.
- Seed demo aislado, determinista y conciliado.
- Pantalla de salud sin exposición de detalles internos.
- Generación, verificación de base, pruebas, lint, tipos y build exitosos.

Estado: completada localmente. Las migraciones, el seed repetido, la conciliación financiera y el aislamiento multiusuario fueron verificados contra PostgreSQL 18 el 18 de noviembre de 2026.

## Fase 2: Captura Financiera Segura

- Sesión obligatoria y autorización cercana a cada consulta.
- CRUD de cuentas y operaciones mediante DTO y Zod.
- Servicios transaccionales para compras, transferencias, pagos, devoluciones y MSI.
- Idempotencia de servidor y auditoría de mutaciones.
- Pruebas de aislamiento entre usuarios y concurrencia.

Estado: en desarrollo. La sesión privada, el acceso móvil, la DAL de autorización, el bootstrap de propietario, las cuentas y la captura idempotente de ingresos, compras, transferencias propias y pagos de tarjeta están implementados. Devoluciones y MSI todavía no están habilitados para escritura real.

## Fase 3: Lectura Y Planeación

- Dashboard separado por consumo, flujo de efectivo y deuda.
- Presupuestos, metas, suscripciones y cierres mensuales.
- Filtros temporales, conciliación y explicaciones trazables.
- Accesibilidad, rendimiento y pruebas end-to-end de recorridos principales.

## Fase 4: Proyección Y Portabilidad

- Simuladores y escenarios sin alterar hechos históricos.
- Exportaciones verificables y contratos públicos versionados.
- PWA instalable y APK reproducible mediante Trusted Web Activity.
- Asociación segura entre dominio HTTPS y aplicación Android.
- Firma separada para instalación personal y publicación posterior en Google Play.
- Ficha, políticas y pruebas de publicación preparadas antes del primer release público.
- Automatizaciones opcionales con consentimiento explícito.
- Cualquier conexión bancaria requiere una autorización independiente, revisión de seguridad y manejo de secretos dedicado.
