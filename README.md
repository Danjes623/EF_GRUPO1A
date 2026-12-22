# Estructura Financiera ERP Seven

Aplicativo web para consultar la estructura financiera del Grupo1A por empresa, hoja y versión. La consulta es pública. La carga de archivos Excel se autoriza con OTP por correo.

## Requisitos

- Node.js `>=22.13`
- pnpm `12.x`

## Arranque local

```powershell
pnpm install
Copy-Item config\.env.example .env
pnpm dev
```

- Web: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:3001`
- Salud de API: `http://127.0.0.1:3001/api/health`

La primera ejecución crea la estructura de carpetas de la base de datos SQLite.

## Scripts

| Comando | Uso |
|---|---|
| `pnpm dev` | Levanta API y web en desarrollo. |
| `pnpm build` | Compila paquetes, API y web. |
| `pnpm lint` | Ejecuta ESLint sobre el repositorio. |
| `pnpm format` | Formatea con Prettier. |
| `pnpm test` | Ejecuta pruebas unitarias con Vitest. |
| `pnpm typecheck` | Verifica TypeScript en todos los paquetes. |
| `pnpm test:e2e` | Ejecuta pruebas E2E con Playwright. |
| `pnpm respaldar:sqlite` | Crea una copia consistente de SQLite. |

## Estructura

- `apps/api`: API Fastify, SQLite y migraciones.
- `apps/web`: interfaz React, Vite, Tailwind CSS y shadcn/ui.
- `packages/shared`: esquemas Zod y utilidades compartidas.
- `scripts`: scripts operativos.
- `db/app`: migraciones SQL.
- `data/`: base SQLite, archivos cargados y respaldos. No se versiona.
- `docs/`: plan del proyecto.

## Variables de entorno

Usar `config/.env.example` como plantilla. No versionar `.env`.
