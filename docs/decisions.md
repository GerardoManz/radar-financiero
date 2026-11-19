# Decisiones Técnicas

## ADR-001: PostgreSQL Y Prisma 7

PostgreSQL es el sistema de registro. Prisma aporta tipos, migraciones y transacciones; `@prisma/adapter-pg` es obligatorio en Prisma 7. SQLite no es alternativa automática.

## ADR-002: Centavos Enteros

Todos los importes persistidos usan `BigInt`. El frontend y las APIs recibirán y devolverán cadenas de centavos. Esto evita pérdida de precisión por IEEE-754.

## ADR-003: Fechas Civiles Separadas

Eventos exactos usan `DateTime` UTC. Vencimientos, periodos y fechas sin hora usan `@db.Date`. Los límites mensuales se calculan en la zona del usuario y se consultan como `[inicio, fin)`.

## ADR-004: Operación Y Movimientos

`FinancialOperation` describe el hecho de negocio con importe positivo. `AccountMovement` describe el efecto firmado sobre cada cuenta. Una transferencia tiene dos movimientos que suman cero; un pago de tarjeta tiene salida bancaria y reducción del pasivo.

## ADR-005: Seed Demo Aislado

El seed reconstruye únicamente `demo-user-radar-financiero` dentro de una transacción. La fecha de referencia es configurable. Los identificadores usados como oráculos de escenario son estables; los catálogos internos pueden usar identificadores generados. No existe borrado global.

## ADR-006: Autenticación Mantenida

Better Auth proporciona sesiones y autenticación por correo. Las operaciones financieras futuras deberán obtener el usuario desde `auth.api.getSession` y volver a comprobar propiedad en la capa de datos.

El registro público permanece deshabilitado salvo que `ALLOW_SIGN_UP` sea exactamente `"true"`. Habilitarlo requiere completar verificación de correo, recuperación de cuenta y controles antiabuso.

## ADR-007: Propiedad En Profundidad

Toda fila financiera privada declara propietario directamente cuando necesita autorización independiente. PostgreSQL usa llaves foráneas compuestas para impedir relaciones entre usuarios distintos; Prisma conserva relaciones simples para evitar ambigüedad entre campos compartidos. La capa de datos seguirá validando sesión y propiedad aunque la base también rechace cruces.

## ADR-008: PWA Primero, APK Después

La experiencia móvil reutiliza la aplicación Next.js como PWA responsive. El APK será una Trusted Web Activity vinculada a un despliegue HTTPS mediante Digital Asset Links. Esta ruta mantiene Prisma y secretos en servidor, reduce duplicación y permite evolucionar hacia un cliente nativo separado solo si aparecen requisitos nativos concretos.
