# 08 - Fases y tareas

> Se construye por fases. Cada fase termina con algo probable. Marcar `[x]` al completar.
> Orden obligatorio: F0 -> F1 -> F2 -> F3 -> F4 -> F5 -> F6.
> F7 es backlog fuera de alcance de la versión 1.

## Fase 0 - Fundaciones

**Meta:** proyecto corriendo con stack, diseño base, SQLite y salud de API.

- [x] **T0.1 Crear monorepo pnpm**
  - `pnpm-workspace.yaml` con `apps/*` y `packages/*`.
  - `package.json` raíz con scripts `dev`, `build`, `lint`, `format`, `test`, `typecheck`.
  - TypeScript estricto con `tsconfig.base.json`.
  - ESLint 9 + Prettier + Vitest en raíz.
- [x] **T0.2 Crear `packages/shared`**
  - Estructura `src/index.ts`, build con `tsc`.
  - Dependencia `zod`.
- [x] **T0.3 Crear `apps/api`**
  - Fastify 5, `@fastify/cookie`, `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/multipart`.
  - Dependencias `exceljs-community`, `nodemailer`, `zod`.
  - Endpoint `GET /api/health`.
  - Configuración de entorno validada con Zod (`src/config/env.ts`).
- [x] **T0.4 Crear `apps/web`**
  - Vite + React 19 + TypeScript.
  - Tailwind CSS v4 con tokens de `docs/06-ui-ux.md` en `src/index.css`.
  - shadcn/ui inicializado con base Radix, iconos Material Symbols Outlined.
  - Fuentes locales `@fontsource/commissioner`, `@fontsource/red-hat-display`, `@fontsource/reddit-mono`.
  - TanStack Query y TanStack Table.
  - Logos placeholder SVG de 5 empresas en `public/logos/`.
- [x] **T0.5 SQLite y migraciones**
  - `apps/api/src/db/conexion.ts` con `node:sqlite`, WAL y foreign keys.
  - Runner de migraciones `apps/api/src/db/migraciones.ts`.
  - Migración `db/app/001_esquema_inicial.sql` (se crea en T1.1; F0 deja runner y tabla de control).
  - Script `scripts/respaldar-sqlite.ts`.
- [x] **T0.6 Documentación base del repositorio**
  - `README.md` raíz con arranque local.
  - `config/.env.example`.
  - `.gitignore` excluye `.env`, `data/`, `node_modules`, `dist`, archivos temporales.
  - `docs/` completo (estos documentos).
- [x] **T0.7 Playwright configurado**
  - Proyecto Chromium y viewport móvil.
  - Script `test:e2e`.

**Aceptación F0**
- `pnpm install` sin errores.
- `pnpm dev` levanta API y web.
- `GET /api/health` responde `estado: "ok"`.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` en verde.
- La web muestra shell vacío con tokens y fuentes aplicadas.

## Fase 1 - Modelo de datos y parser Excel

**Meta:** esquema completo y lector confiable de los 19 archivos reales.

- [x] **T1.1 Migración de tablas de dominio**
  - `empresas` con seed de 5 empresas (Viva1A activa).
  - `tipos_hoja`.
  - `cargas` con índice único parcial de versión vigente.
  - `hojas_carga`, `estructura_registros`, `notas_hoja`.
  - `cargas_pendientes`, `otp_codigos`, `autorizaciones_carga`, `eventos_auditoria`.
  - Todos los índices de `docs/03-modelo-datos.md`.
- [x] **T1.2 Utilidades compartidas**
  - `normalizarEncabezado`.
  - `extraerVersion` y `versionNum` con pruebas.
  - `normalizarTextoBusqueda` sin tildes.
  - `formatearPorcentaje` y parseo de porcentaje con coma.
  - Esquemas Zod de API y error.
- [x] **T1.3 Lector de libros Excel**
  - Leer `.xlsx` con `exceljs-community`.
  - Detectar estado visible/oculto.
  - Importar todas las hojas salvo `HojaN` (`Hoja1`). El selector muestra solo las 4 hojas canónicas.
  - Detectar encabezado en filas 1 a 20.
  - Mapa de columnas por encabezado normalizado.
  - Clasificar tipo de hoja por nombre.
  - Error `HOJA_INVALIDA` si hoja visible `EF - *` no tiene encabezado o campos mínimos.
- [x] **T1.4 Expansión de celdas y clasificación de filas**
  - Expandir celdas combinadas antes de clasificar.
  - Detectar fila vacía, encabezado repetido, sección, dato y nota.
  - Mantener `seccion` vigente por hoja.
  - Convertir códigos numéricos a texto entero.
  - Normalizar textos y porcentajes.
  - Calcular `texto_busqueda`.
- [x] **T1.5 Tests del parser con archivos reales**
  - Leer los 19 archivos de `ESTRUCTURA FINANCIERA/`.
  - Comparar conteos por hoja contra `docs/04-ingesta-excel.md` sección 2.
  - Verificar `Hoja1` omitida en V752025 (`NO_EF`) y en V782026 (`OCULTA`).
  - Verificar `EF - PROCESO ESPECIALES`: H es `codigo_centro_costos`.
  - Verificar rangos combinados `B23:B25`, `D183:D206`, `H183:H206`.
  - Verificar secciones `REGIONAL COSTA` y `PROCESO IMAGENOLOGIA`.
  - Verificar fila 211 de V872026 ignorada como encabezado repetido.
  - Casos inválidos: extensión, nombre sin versión, ZIP dañado, hoja sin encabezado, archivo > 10 MB.
- [x] **T1.6 CLI de análisis**
  - `pnpm analizar:excel --carpeta "ESTRUCTURA FINANCIERA"`.
  - Imprime por archivo: versión, hojas importadas/omitidas, conteos, advertencias.
  - No escribe en SQLite.

**Aceptación F1**
- Tests del parser verdes con los 19 archivos.
- Los conteos coinciden con la tabla de referencia o la diferencia está justificada en el test.
- El CLI de análisis reporta las 19 versiones sin escribir datos.

## Fase 2 - Carga inicial histórica

**Meta:** base SQLite cargada con las 19 versiones y catálogo de hojas de Viva1A.

- [x] **T2.1 Servicio de cargas**
  - `confirmarCarga` transaccional con generación de `id_carga`.
  - Upsert de `tipos_hoja` por empresa y nombre de hoja con orden estable.
  - Inserción de `cargas`, `hojas_carga`, `estructura_registros`, `notas_hoja` y `filas_excel`.
  - Lógica de reemplazo de versión con `reemplaza_a`, `reemplazada_por`, `reemplazada_en`.
  - Copia de archivo a `data/archivos/<hash>.xlsx`.
  - Eventos de auditoría `CARGA_CONFIRMADA` y `REEMPLAZO_CONFIRMADO`.
  - Rollback completo ante cualquier error.
- [x] **T2.2 Script `scripts/importar-historicos.ts`**
  - Lee carpeta fuente, extrae versión, ordena por `versionNum`.
  - Empresa `viva1a`, origen `inicial`, usuario `SISTEMA`.
  - Idempotente: omite versiones vigentes existentes salvo `--reemplazar`.
  - Reporte final por versión.
- [x] **T2.3 Script `scripts/verificar-datos.ts`**
  - Verifica que cada versión tenga una sola carga vigente.
  - Verifica que el catálogo de Viva1A tenga 4 hojas: `regionales`, `proceso-especiales`, `proyectos-marcha`, `cuentas-medicas`.
  - Verifica totales por versión y hoja.
  - Verifica `filas_excel` preservadas.
  - Verifica que no existan registros huérfanos.
- [x] **T2.4 Pruebas de integración de carga**
  - Carga de un archivo crea carga, hojas y registros.
  - Reemplazo deja anterior `reemplazada` y nueva `vigente`.
  - Dos cargas simultáneas de la misma versión no dejan dos vigentes.
  - Error simulado en inserción hace rollback completo.
  - Re-ejecución de carga inicial no duplica.

**Aceptación F2**
- `pnpm importar:historicos` deja 19 cargas vigentes, `C-000001` a `C-000019`.
- Catálogo de Viva1A con 4 hojas.
- `pnpm verificar:datos` en verde.
- Segunda ejecución de importación no inserta nada.

## Fase 3 - API de lectura

**Meta:** API pública para inicio, empresa, hojas, versiones, registros e historial.

- [x] **T3.1 Endpoints de empresas**
  - `GET /api/empresas` con resumen de empresa activa.
  - `GET /api/empresas/:slug/resumen`.
  - `GET /api/empresas/:slug/hojas` con conteo por hoja de la versión más reciente y `columnasFiltro`.
  - `GET /api/empresas/:slug/hojas/:hoja/versiones`.
  - Manejo de `EMPRESA_PROXIMAMENTE` y `HOJA_NO_ENCONTRADA`.
- [x] **T3.2 Endpoint de registros**
  - `GET /api/empresas/:slug/hojas/:hoja/registros`.
  - Versión por defecto: última vigente que contenga la hoja.
  - Filtros por sucursal, proyecto, área, centro, regional, zonal, asegurador, sección, rango de porcentaje y texto `q`.
  - Facetas por campo sobre la versión y hoja.
  - Paginación y orden configurable.
  - `GET /api/empresas/:slug/registros/:id` con detalle.
- [x] **T3.3 Endpoint de historial**
  - `GET /api/empresas/:slug/historial` paginado.
  - Incluye cargas vigentes y reemplazadas.
  - Enmascara cédula y correo.
- [x] **T3.4 Pruebas de API**
  - Integración con base temporal cargada con los 19 archivos.
  - Filtros combinados devuelven conteos esperados.
  - Búsqueda sin tildes y mayúsculas.
  - Versión sin hoja devuelve lista vacía.
  - Empresa inactiva devuelve 409.
  - Validación Zod de parámetros.
  - Rendimiento: consulta típica menor a 200 ms.

**Aceptación F3**
- Todos los endpoints de lectura de `docs/05-api.md` funcionan.
- Las pruebas de integración están en verde.
- Consulta paginada de la hoja más grande (389 registros) responde en menos de 200 ms.

## Fase 4 - Interfaz de consulta

**Meta:** inicio con logo de aplicación pendiente y selector de empresa, catálogo de hojas, visor e historial.

- [x] **T4.1 Shell visual y librería de componentes**
  - Tokens CSS de `docs/06-ui-ux.md`.
  - Componentes shadcn/ui necesarios: `button`, `card`, `badge`, `input`, `field`, `select`, `popover`, `command`, `table`, `sheet`, `drawer`, `dialog`, `alert-dialog`, `empty`, `alert`, `skeleton`, `pagination`, `breadcrumb`, `sonner`, `input-otp`.
  - Componente de logo placeholder y banda de logos.
- [x] **T4.2 Vista de inicio**
  - Título exacto `Estructura Financiera Grupo1A` y logo placeholder de aplicación pendiente de logo oficial.
  - Botones flotantes con icono para las empresas.
  - Viva1A desplegable con resumen real y enlace `Explorar estructura`.
  - Cuatro botones de empresas próximas deshabilitados con etiqueta `Próximamente`.
  - Entrada orquestada respetando movimiento reducido.
  - Responsive y foco visible.
- [x] **T4.3 Vista de empresa Viva1A (`/empresa/:slugEmpresa`)**
  - Encabezado con migas, resumen de versión vigente y botón `Cargar Excel`.
  - Selector de hojas desde `GET /api/empresas/viva1a/hojas`.
  - Estado de hoja sin datos en versión vigente.
  - Historial reciente con botón `Ver todo` que abre panel de historial en la misma vista.
- [x] **T4.4 Visor de hoja integrado (`/empresa/:slugEmpresa?hoja=...`)**
  - Selector de hojas siempre visible en la vista de empresa; cambiar hoja actualiza el query `hoja`.
  - Selector de versión con última por defecto.
  - Búsqueda con debounce y filtros según hoja y facetas.
  - Chips de filtros activos, limpiar filtros, sincronización con URL.
  - Tabla paginada con encabezado fijo, códigos monoespaciados y barra de porcentaje.
  - Panel de detalle de fila con `Sheet` en escritorio y `Drawer` en móvil.
  - Estados: carga, vacío, error, versión sin hoja, filtros sin resultados.
  - En móvil: filtros en `Drawer`, tabla con scroll horizontal y primera columna fija.
- [x] **T4.5 Historial en panel (sin ruta propia)**
  - `Sheet` en escritorio y `Drawer` en móvil dentro de `/empresa/:slugEmpresa`.
  - Tabla con ID carga, versión, fecha Bogotá, empresa, usuario, estado y registros.
  - Filtro por estado.
  - Relación de reemplazo visible.
  - Vista móvil en tarjetas.
- [x] **T4.6 Revisión visual y accesibilidad**
  - Capturas Playwright en 360, 768 y 1440 px.
  - Revisión con `web-design-guidelines` y `ui-ux-pro-max` (`references/pro-rules.md`).
  - Contraste AA, teclado, foco, `aria-live` de resultados, reduced motion.
  - Sin errores de consola ni scroll horizontal de página.
- [x] **T4.7 Pruebas de componentes y E2E de consulta**
  - Vitest + Testing Library para componentes críticos.
  - E2E: inicio -> Viva1A -> Regionales -> versión anterior -> filtro -> detalle.
  - E2E: búsqueda sin tildes.
  - E2E: hoja sin datos en versión inexistente (simulada con mock) y filtros sin resultados.
  - E2E: historial muestra carga reemplazada (simulada con mock).

**Aceptación F4**
- Flujo de consulta completo en escritorio y móvil.
- Solo 2 rutas principales: `/` y `/empresa/:slugEmpresa`; hoja seleccionada en query `hoja`.
- Catálogo de hojas viene de la API.
- Cada hoja abre en la versión más reciente.
- Cambiar versión conserva la hoja.
- Historial visible en panel dentro de la vista de empresa.
- Checklist visual de `docs/06-ui-ux.md` sección 10 completo.

## Fase 5 - OTP y carga web

**Meta:** carga de Excel autorizada por correo, con previsualización, reemplazo y auditoría.

- [ ] **T5.1 Allowlist y correo**
  - `apps/api/src/auth/usuarios-autorizados.ts` con datos de ejemplo.
  - `ServicioCorreo` con implementación `log` y `smtp`.
  - Plantilla HTML y texto plano del correo.
  - Configuración `CORREO_MODO`, SMTP, `OTP_SAL` en `.env`.
  - Pruebas de plantilla y envío en modo `log`.
- [ ] **T5.2 Servicio OTP**
  - `solicitarOtp`: validaciones, invalidación previa, límites, hash, envío.
  - `verificarOtp`: búsqueda, comparación en tiempo constante, intentos, expiración, bloqueo.
  - `crearAutorizacionCarga` y `validarAutorizacionCarga`.
  - Endpoints `/api/cargas/otp/solicitar`, `/api/cargas/otp/verificar`, `/api/cargas/autorizacion`.
  - Cookie `autorizacion_carga` con atributos de seguridad.
  - Eventos de auditoría.
- [ ] **T5.3 Flujo de carga en backend**
  - `POST /api/cargas/previsualizar` con `@fastify/multipart`.
  - Validaciones de archivo, versión, hojas y parser.
  - Persistencia temporal en `cargas_pendientes` con TTL 15 min.
  - `POST /api/cargas/confirmar` con transacción, reemplazo y consumo de autorización.
  - `POST /api/cargas/cancelar`.
  - Limpieza de temporales vencidos.
  - Registro de `ARCHIVO_DUPLICADO` y `VERSION_EXISTENTE`.
- [ ] **T5.4 Modal de carga en frontend**
  - Paso 1 cédula, Paso 2 código OTP con reenvío, Paso 3 archivo con previsualización y advertencias, Paso 4 confirmación.
  - Aviso y `AlertDialog` de reemplazo.
  - Errores de API junto a cada campo.
  - Panel de éxito con ID de carga, versión y totales.
  - Invalidación de queries de empresa, hojas, registros e historial.
  - En desarrollo con `CORREO_MODO=log`, pista del código solo visible para pruebas locales.
- [ ] **T5.5 Pruebas de integración y E2E de carga**
  - Integración: solicitar, verificar, previsualizar, confirmar.
  - Integración: código incorrecto, expirado, bloqueado, reenvío en espera, límite por hora.
  - Integración: confirmar sin cookie, con cookie usada, con validación ajena.
  - Integración: carga nueva, reemplazo, archivo duplicado, versión existente sin confirmar.
  - Integración: error en parser no deja carga parcial.
  - E2E: flujo completo de carga con archivo de prueba.
  - E2E: reemplazo de versión y verificación en historial y visor.
  - E2E: archivo inválido y corrección.
  - Pruebas de seguridad de `docs/07-autenticacion-carga.md` sección 9.

**Aceptación F5**
- Una persona autorizada solicita código, lo recibe en modo `log`, verifica, previsualiza y confirma una carga.
- La carga aparece en historial con ID, versión, fecha Bogotá, empresa y usuario.
- El catálogo y los registros se actualizan.
- El reemplazo deja la carga anterior como `reemplazada`.
- Persona no autorizada y código inválido no permiten cargar.
- No existe forma de saltar OTP, cookie o validaciones.

## Fase 6 - Calidad, seguridad y despliegue

**Meta:** aplicación lista para servidor interno con SMTP real, backups y manuales.

- [ ] **T6.1 Endurecimiento HTTP y configuración**
  - Helmet con CSP de producción.
  - CORS restringido.
  - Rate limits por ruta.
  - Validación de `Origin` en escritura.
  - Timeouts de servidor y límites multipart.
  - Revisión de logs sin datos sensibles.
  - `pnpm audit` sin vulnerabilidades altas abiertas o mitigadas.
- [ ] **T6.2 Rendimiento y datos**
  - `EXPLAIN QUERY PLAN` de consultas principales; índices usados.
  - Prueba de carga simple con 50 solicitudes concurrentes.
  - Tamaño de SQLite y tiempo de importación inicial documentados.
  - Revisión de normalización de búsqueda para tildes.
- [ ] **T6.3 Backups y restauración**
  - `pnpm respaldar:sqlite` crea copia consistente y rota últimos N.
  - Procedimiento de restauración documentado y probado.
  - Backups excluidos del repositorio.
  - Recomendación de tarea programada diaria.
- [ ] **T6.4 Build y despliegue**
  - `pnpm build` genera API y web.
  - Guía Windows (PM2 o NSSM) y Linux (systemd).
  - Proxy reverso con TLS.
  - Variables de entorno de producción.
  - Health check monitoreado.
  - Runbook de arranque, parada y actualización.
- [ ] **T6.5 Documentación final**
  - `README.md` raíz actualizado.
  - Manual de usuario en `docs/10-manual-usuario.md`.
  - Documento de operación y despliegue en `docs/09-pruebas-despliegue-operacion.md`.
  - Registro de decisiones y pendientes actualizado.
- [ ] **T6.6 Regresión final**
  - Suite unitaria, integración y E2E en verde.
  - Checklist visual y de accesibilidad completo.
  - Prueba de carga real con SMTP en modo de pruebas.
  - Prueba de reemplazo real controlado.

**Aceptación F6**
- Build de producción funcional en entorno interno.
- SMTP real envía OTP correctamente.
- Backup y restauración probados.
- Manual de usuario y runbook disponibles.
- Checklist de seguridad completo.

## Fase 7 - Backlog (fuera de alcance v1)

- [ ] Activar una empresa nueva: seed de nombre y logo, lista de autorizados, carpeta de Excel y carga inicial.
- [ ] Exportar resultados filtrados a CSV o Excel.
- [ ] Vista comparativa entre dos versiones de una hoja.
- [ ] Limpieza o anonimización de cargas antiguas reemplazadas si el cliente lo solicita.
- [ ] Autenticación de consulta si cambia el requisito de acceso público.
- [ ] Notificación por correo al autor cuando su carga se confirma.

## Definición de terminado por tarea

- Código en TypeScript estricto sin `any` injustificado.
- Pruebas correspondientes escritas y en verde.
- `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- Documento de `docs/` actualizado si cambia contrato, esquema o UI.
- Sin secretos ni datos reales en el repositorio.
- Criterio de aceptación de la tarea verificado manualmente o con prueba automatizada.

## Orden de ejecución sugerido

1. F0 completa.
2. F1 completa con fixtures reales.
3. F2 completa y verificación de los 19 archivos.
4. F3 con pruebas de integración.
5. F4 en dos entregas: T4.1-T4.3 (inicio, empresa, catálogo) y T4.4-T4.7 (visor, historial, QA).
6. F5 en dos entregas: backend (T5.1-T5.3) y frontend + E2E (T5.4-T5.5).
7. F6 completa.
