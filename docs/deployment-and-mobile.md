# Despliegue HTTPS, PWA Instalable y Empaquetado Android (TWA / APK)

Esta guía documenta cómo llevar **Radar Financiero** a producción sobre HTTPS para que:
1. Funcione el Service Worker (`/sw.js`), la instalación PWA en iOS/Android y la cámara nativa del escáner OCR (`capture="environment"`).
2. Opcionalmente se empaquete como app nativa Android (`.apk` / `.aab`) mediante **Trusted Web Activity (TWA)** con Bubblewrap, sin exponer llaves privadas en el repositorio.

---

## 1. Requisitos de producción (HTTPS obligatorio)

Los navegadores móviles requieren **origen seguro (`https://`)** para:
- Registrar el Service Worker (`/sw.js`).
- Habilitar el prompt nativo de instalación PWA (`beforeinstallprompt`).
- Acceder a la cámara trasera desde el escáner OCR en cualquier dispositivo móvil.
- Activar cookies `__Secure-` de Better Auth (`useSecureCookies: true`).

### Variables de entorno obligatorias en producción

Configúralas en tu plataforma (ej. Vercel, Fly.io, Railway o VPS con Caddy/Nginx):

```env
DATABASE_URL="postgresql://usuario:clave@host-postgres:5432/radar_financiero?sslmode=require"
BETTER_AUTH_SECRET="<mínimo 32 caracteres aleatorios generados con openssl rand -base64 48>"
BETTER_AUTH_URL="https://tu-dominio.com"
BETTER_AUTH_TRUSTED_ORIGINS="https://tu-dominio.com"
ALLOW_SIGN_UP="false"
```

> [!IMPORTANT]
> Mantén `ALLOW_SIGN_UP="false"` en producción personal una vez creada tu cuenta, o ábrelo temporalmente solo mientras registras tu usuario y vuelve a cerrarlo.

### Pasos de despliegue (ej. Vercel + Neon / Supabase / Prisma Postgres)

1. Crea una base de datos PostgreSQL gestionada con TLS (`sslmode=require`).
2. Ejecuta migraciones contra la base de producción:
   ```bash
   npx prisma migrate deploy
   ```
3. Configura las variables de entorno anteriores en el proveedor web.
4. Verifica el build de producción:
   ```bash
   npm run build
   ```
5. Abre `https://tu-dominio.com/app/settings` y confirma:
   - Conectividad `En línea`.
   - Botón o instrucciones de instalación PWA.
   - Exportación JSON/CSV funcional.

---

## 2. Seguridad del Service Worker y Modo Offline

El Service Worker (`public/sw.js`) sigue una política conservadora para aplicaciones financieras:
- **SÍ cachea**: `/offline.html`, `/radar-icon.svg`, `/manifest.webmanifest` y bundles estáticos inmutables `/_next/static/*`.
- **NUNCA cachea**: `/api/*`, sesiones de Better Auth ni el HTML privado de `/app/*`.
- **Cola offline idempotente**: las capturas rápidas realizadas desde el botón `+` sin conexión se encolan en `localStorage` con su `requestId` UUID y se envían automáticamente a `createQuickOperationAction` al recuperar conectividad, aprovechando la idempotencia en PostgreSQL para evitar duplicados.

---

## 3. Instalación directa como App (iOS y Android sin tienda)

- **iPhone / iPad (Safari)**: abre `https://tu-dominio.com` → toca **Compartir** → **Agregar a pantalla de inicio**.
- **Android (Chrome)**: abre `https://tu-dominio.com` → toca el aviso **Instalar app** (o entra a `/app/settings` y pulsa **Instalar Radar Financiero**).

---

## 4. Generar APK / AAB Android (Trusted Web Activity con Bubblewrap)

Cuando ya tengas el dominio HTTPS publicado:

1. Instala Bubblewrap CLI globalmente en tu máquina de desarrollo:
   ```bash
   npm install -g @bubblewrap/cli
   ```
2. Inicializa el proyecto Android en una carpeta **fuera del repositorio** (para nunca commitear el keystore):
   ```bash
   mkdir ../radar-financiero-android
   cd ../radar-financiero-android
   bubblewrap init --manifest=https://tu-dominio.com/manifest.webmanifest
   ```
3. Compila el paquete firmado:
   ```bash
   bubblewrap build
   ```
4. Obtén la huella SHA-256 de tu keystore y publícala en `public/.well-known/assetlinks.json` tomando como plantilla `public/.well-known/assetlinks.json.example`:
   ```bash
   keytool -list -v -keystore android.keystore -alias android
   ```
5. Copia `public/.well-known/assetlinks.json.example` a `public/.well-known/assetlinks.json` con tu `package_name` y `sha256_cert_fingerprints` reales, vuelve a desplegar HTTPS y verifica que `https://tu-dominio.com/.well-known/assetlinks.json` responda `200 OK` con `Content-Type: application/json`.
6. Instala `app-release-signed.apk` en tu teléfono o sube `app-release-bundle.aab` a Google Play Console.
