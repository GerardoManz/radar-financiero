# Control De Versiones

El repositorio usa Git con `main` como rama principal. Los commits, remotos y publicaciones se crean únicamente con autorización explícita.

## Convenciones

- Commits pequeños y verificables con mensajes imperativos.
- No versionar `.env`, secretos, bases locales, llaves de firma ni artefactos de compilación.
- Mantener `.env.example` sin credenciales reales.
- Ejecutar pruebas, lint, tipos y build antes de cerrar un corte.
- Aplicar migraciones primero sobre una base desechable y conservar cada migración aplicada.
- No reescribir historial compartido ni hacer `force push`.

`.github/workflows/ci.yml` ejecuta generación de Prisma, pruebas, lint, tipos y build. Usa una URL sintáctica de PostgreSQL solo para inicializar configuración durante la compilación; no representa una base ni contiene credenciales reales. Las migraciones conectadas requieren un entorno de integración separado.

## Cortes

La versión de `package.json` sigue SemVer:

- `0.1.x`: fundación de Fase 1.
- `0.2.x`: captura financiera de Fase 2.
- `0.3.x`: lectura y planeación de Fase 3.
- `1.0.0`: alcance personal estable y empaquetado Android reproducible.

Una etiqueta de versión requiere pruebas completas, migración verificada y notas breves del cambio. Las llaves de firma Android se administran fuera del repositorio y deben contar con respaldo seguro.

La distribución prevista incluye APK personal y Google Play. La llave de carga de Play y cualquier llave de firma para instalación directa deben permanecer fuera de Git; su rotación y respaldo se documentarán sin registrar secretos.
