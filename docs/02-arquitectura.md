# 02 - Arquitectura

## 1. Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Lenguaje | TypeScript estricto | Un solo lenguaje en API, web y compartido. |
| Gestor de paquetes | pnpm con workspaces | Igual al proyecto SP. |
| Runtime | Node.js >= 22.13 | `node:sqlite` integrado, sin dependencias nativas. |
| Backend | Fastify 5 | Ligero, rápido, validación y plugins. |
| Validación | Zod | Esquemas compartidos entre API y frontend. |
| Base de datos | SQLite con `node:sqlite` | Cargas poco frecuentes. Sin instalación adicional. |
| Excel | `exceljs-community` | Lectura de `.xlsx` con celdas combinadas. Se evita `xlsx` de SheetJS. |
| Correo | `nodemailer` | Envío de OTP por SMTP. Modo `log` para desarrollo. |
| Logs | `pino` (incluido en Fastify) | Logs estructurados sin datos sensibles. |
| Frontend | React 19 + Vite | Desarrollo rápido. Igual que SP. |
| Lenguaje de estilos | Tailwind CSS v4 | Tokens semánticos y utilidades. |
| Componentes | shadcn/ui (Radix) | Componentes accesibles con código local. |
| Datos remotos | TanStack Query | Estados de carga, error y caché. |
| Tablas | TanStack Table | Control de columnas, orden y paginación. |
| Fuentes | `@fontsource/commissioner`, `@fontsource/red-hat-display`, `@fontsource/reddit-mono` | Fuentes locales sin CDN. |
| Iconos | `@fontsource-variable/material-symbols-outlined` | Iconografía única Material Symbols Outlined mediante `Icono`. |
| Pruebas unitarias | Vitest | API, parser y utilidades. |
| Pruebas E2E | Playwright | Flujos de consulta, OTP y carga. |
| Calidad | ESLint + Prettier + `pnpm audit` | Consistencia y seguridad. |

## 2. Estructura del repositorio

```
Estructura_Financiera_ERP_Seven/
├─ ESTRUCTURA FINANCIERA/        # Excel fuente originales (no se modifican)
├─ apps/
│  ├─ api/
│  │  ├─ src/
│  │  │  ├─ auth/                # Allowlist, OTP, autorización de carga
│  │  │  ├─ config/              # Variables de entorno validadas con Zod
│  │  │  ├─ db/                  # Conexión SQLite, migraciones, repositorios
│  │  │  ├─ dominio/             # Cargas, reemplazo, versiones, filtros
│  │  │  ├─ excel/               # Lector, mapeo de columnas, normalización
│  │  │  ├─ routes/              # Rutas Fastify
│  │  │  ├─ util/                # Fechas Bogotá, texto normalizado, hashes
│  │  │  ├─ app.ts
│  │  │  └─ index.ts
│  │  ├─ test/
│  │  └─ package.json
│  └─ web/
│     ├─ src/
│     │  ├─ assets/              # Logos placeholder
│     │  ├─ components/ui/       # Componentes shadcn/ui
│     │  ├─ components/          # Componentes de negocio
│     │  ├─ features/
│     │  │  ├─ inicio/
│     │  │  ├─ empresa/
│     │  │  ├─ hoja/
│     │  │  ├─ historial/
│     │  │  └─ carga/
│     │  ├─ hooks/
│     │  ├─ lib/
│     │  ├─ App.tsx
│     │  ├─ index.css
│     │  └─ main.tsx
│     └─ package.json
├─ packages/
│  └─ shared/                    # Tipos, esquemas Zod, reglas de versión y labels
├─ db/
│  └─ app/                       # Migraciones SQL numeradas
├─ scripts/
│  ├─ importar-historicos.ts
│  ├─ respaldar-sqlite.ts
│  └─ verificar-datos.ts
├─ data/                         # Gitignored: SQLite y archivos cargados
│  ├─ estructura-financiera.sqlite
│  ├─ archivos/                  # Copia del Excel por hash SHA-256
│  └─ tmp/                       # Previsualizaciones pendientes
├─ docs/
├─ config/
│  └─ .env.example
├─ package.json
├─ pnpm-workspace.yaml
└─ README.md
```

## 3. Diagrama de alto nivel

```
Navegador (React + Vite)
   |  HTTPS / HTTP interno
   v
API Fastify (TypeScript)
   |-- /api/empresas, /hojas, /registros, /historial  (lectura pública)
   |-- /api/cargas/otp/*, /previsualizar, /confirmar  (OTP + cookie de carga)
   |
   |-- Repositorios SQLite (node:sqlite)
   |      data/estructura-financiera.sqlite
   |
   |-- Servicio Excel (exceljs-community)
   |      lee .xlsx, expande combinadas, normaliza
   |
   |-- Servicio de correo (nodemailer)
          modo log (desarrollo) | modo smtp (producción)
```

## 4. Capas de la API

| Capa | Responsabilidad |
|---|---|
| `routes/` | Definir endpoints, validar entrada con Zod, mapear errores a HTTP. |
| `dominio/` | Reglas de cargas, reemplazo, consulta, filtros y catálogo de hojas. |
| `excel/` | Leer libro, detectar encabezados, expandir celdas combinadas, clasificar filas, normalizar valores. |
| `db/` | Conexión SQLite, migraciones, repositorios con SQL parametrizado. |
| `auth/` | Allowlist, generación y verificación OTP, autorización de carga, envío de correo. |
| `config/` | Leer y validar variables de entorno al arrancar. |

Regla: las rutas no arman SQL. Las rutas llaman servicios y repositorios. Todo SQL usa parámetros enlazados.

## 5. Principios de diseño

1. El navegador solo consulta la API. Nunca lee archivos ni SQLite.
2. La consulta es pública. La escritura de cargas exige OTP.
3. Toda carga se guarda en una transacción. Si una hoja falla, no se guarda nada.
4. La versión vigente por empresa y versión es única. El reemplazo conserva la carga anterior.
5. Las hojas se descubren del Excel y se guardan en un catálogo por empresa.
6. Los nombres de columnas se mapean por encabezado, no por posición.
7. Las fechas se almacenan en UTC y se presentan en hora de Bogotá.
8. Los datos de autorizados viven en código, no en una tabla de usuarios.
9. Los archivos originales cargados se conservan en `data/archivos/` con su hash.
10. Los secretos viven en `.env`, nunca en el repositorio.

## 6. Capa compartida (`packages/shared`)

Contiene:

- Esquemas Zod de API: respuestas de empresa, hoja, versión, registro, historial, previsualización y errores.
- Tipos derivados con `z.infer`.
- Utilidades puras:
  - `normalizarEncabezado(texto)`
  - `extraerVersion(nombreArchivo)`
  - `formatearPorcentaje(valor)`
  - `normalizarTextoBusqueda(texto)`
- Constantes de códigos de error.
- Etiquetas de tipos de estructura.

## 7. Configuración y variables de entorno

Archivo `config/.env.example`:

```
NODE_ENV=development
PORT=3001
HOST=127.0.0.1
WEB_ORIGIN=http://localhost:5173

# Base de datos y archivos
DB_PATH=./data/estructura-financiera.sqlite
ARCHIVOS_DIR=./data/archivos
TMP_DIR=./data/tmp
CARPETA_EXCEL_FUENTE=./ESTRUCTURA FINANCIERA

# Sesión de carga
OTP_VIGENCIA_MINUTOS=10
OTP_REENVIO_SEGUNDOS=60
OTP_MAX_INTENTOS=5
OTP_MAX_SOLICITUDES_HORA=5
AUTORIZACION_CARGA_MINUTOS=10

# Correo
CORREO_MODO=log
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=Estructura Financiera <no-responder@grupo1a.local>

# Carga máxima
MAX_ARCHIVO_MB=10
```

Validaciones al arrancar:

- `NODE_ENV=production` exige `CORREO_MODO=smtp` y variables SMTP completas.
- En `development` y `test` se permite `CORREO_MODO=log`.
- `DB_PATH`, `ARCHIVOS_DIR` y `TMP_DIR` se crean si no existen.
- Si faltan variables obligatorias, la API no arranca y muestra el mensaje exacto.

## 8. Manejo de archivos

- Los archivos subidos se guardan en `data/archivos/<sha256>.xlsx`.
- Si el mismo hash ya existe, no se duplica.
- La previsualización se guarda en `data/tmp/<validacionId>.json` con TTL de 15 minutos.
- Un job en memoria limpia archivos temporales vencidos al iniciar y cada 10 minutos.
- El archivo original no se sirve por HTTP. Solo el metadato de historial.

## 9. Logging y errores

- Fastify con `pino` en formato JSON.
- En desarrollo, logs legibles.
- Nunca se registra el código OTP, la contraseña SMTP ni el contenido completo del Excel.
- Errores de API con forma estándar:

```json
{
  "error": {
    "codigo": "VERSION_EXISTENTE",
    "mensaje": "La versión V872026 ya existe para Viva1A.",
    "detalles": {}
  }
}
```

## 10. Despliegue

- Build: `pnpm build`.
- API y web compiladas se sirven detrás de un proxy reverso con TLS (IIS, nginx o Caddy).
- En Windows: PM2 o NSSM como servicio.
- En Linux: systemd o PM2.
- La base SQLite y los archivos viven en disco local con backup programado.
- El despliegue detallado está en [09-pruebas-despliegue-operacion.md](09-pruebas-despliegue-operacion.md).

## 11. Decisiones de arquitectura

| ID | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| ADR-01 | SQLite con `node:sqlite` | SQL Server, better-sqlite3 | Cargas poco frecuentes, sin dependencias nativas. |
| ADR-02 | Sin login para consulta | Login con usuarios | Requisito explícito. La consulta es interna. |
| ADR-03 | OTP por carga | Usuario y contraseña | Sin gestión de contraseñas. Autorización por correo. |
| ADR-04 | Allowlist en código | Tabla de usuarios | Igual que SP. Lista pequeña y versionada. |
| ADR-05 | Tabla única de registros | Una tabla por hoja | Filtros, búsqueda y paginación uniformes. |
| ADR-06 | Catálogo `tipos_hoja` por empresa | Lista fija de 4 hojas | Las hojas se descubren del Excel. |
| ADR-07 | Registros de cargas reemplazadas se conservan | Borrado físico | Auditoría completa. |
| ADR-08 | `exceljs-community` | `xlsx` de SheetJS | Fork mantenido y lectura fiable de combinadas. |
| ADR-09 | Copia del Excel por hash | Solo metadatos | Permite auditar y recalcular una carga. |
