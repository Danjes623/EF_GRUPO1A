# Plan del aplicativo Estructura Financiera Grupo1A

> Documento vivo. Versión 1.0 (2026-12-22).
> Proyecto: `Estructura_Financiera_ERP_Seven`.
> Carpeta de trabajo: `Estructura_Financiera_ERP_Seven\docs\`.

## 1. Propósito

Aplicativo web para consultar la estructura financiera del Grupo1A. Carga archivos Excel de estructura financiera a SQLite, los organiza por empresa, hoja y versión, y permite filtrar y buscar los datos sin necesidad de login. La carga de archivos exige autorización por OTP enviado al correo de una persona autorizada.

## 2. Resumen de la solución

- Monorepo TypeScript con pnpm.
- Backend: Fastify + Zod + SQLite (`node:sqlite`) + `exceljs-community` + `nodemailer`.
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + TanStack Query + TanStack Table.
- Base de datos: `data/estructura-financiera.sqlite`.
- Consulta pública, sin login.
- Carga de Excel protegida con cédula autorizada + código OTP de 6 dígitos.
- Cada carga queda en historial con ID de carga, versión, fecha, empresa y usuario.
- Las hojas del Excel se clasifican por empresa y se muestran como tarjetas independientes.
- Al abrir una hoja se muestra por defecto la versión más reciente y se puede filtrar por versión.
- Viva1A es la única empresa activa. Las otras cuatro empresas se muestran como "Próximamente".
- Los 19 Excel existentes en `ESTRUCTURA FINANCIERA\` se cargan con un script de carga inicial.

## 3. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Stack | Igual al proyecto SP: pnpm, TypeScript, Fastify, React + Vite, Tailwind, shadcn/ui, SQLite con `node:sqlite`. |
| Login | No existe login. Consulta pública. |
| Carga | OTP de 6 dígitos por cada carga. Un solo uso. Vence en 10 minutos. |
| Autorización | Lista de personas autorizadas en código: cédula, nombre y correo. |
| Correo | `nodemailer`. Modos `log` (desarrollo) y `smtp` (producción). Placeholders iniciales. |
| Versiones | El explorador muestra todas las versiones vigentes. Última por defecto. |
| Duplicados | Se permite reemplazar una versión existente. La carga anterior queda en historial como `reemplazada`. |
| Hojas ocultas | No se omiten por estar ocultas. Solo se omiten las hojas auxiliares con nombre `Hoja1` (patrón `HojaN`). |
| Hoja `Hoja1` | Se omite siempre, aunque esté visible en V752025. Se registra como hoja omitida. |
| Filas | No se omite ninguna fila. Todas las filas posteriores al encabezado se conservan en `filas_excel`. |
| Clasificación | El selector muestra solo 4 hojas: `EF - REGIONALES`, `EF - PROCESO ESPECIALES`, `EF - PROYECTOS MARCHA`, `EF - CUENTAS MEDICAS`. |
| Navegación | 2 rutas: `/` selector de empresas y `/empresa/:slugEmpresa` con selector de hojas, visor e historial en panel. Hoja seleccionada en query `hoja`. |
| Logos | Inicio usa logo placeholder `G1` de la aplicación hasta recibir logo oficial. Los 5 monogramas de empresas quedan para futuras vistas. |
| Exportación | Fuera de alcance en esta versión. |
| Fechas | Fecha de carga en hora de Bogotá. Almacenamiento interno en UTC. |

## 4. Mapa de documentos

| Documento | Contenido |
|---|---|
| [01-vision-alcance.md](01-vision-alcance.md) | Problema, objetivos, alcance, usuarios, flujo y glosario. |
| [02-arquitectura.md](02-arquitectura.md) | Stack, estructura del repositorio, capas, configuración y despliegue. |
| [03-modelo-datos.md](03-modelo-datos.md) | Esquema SQLite, tablas, índices, reemplazo de versión y consultas. |
| [04-ingesta-excel.md](04-ingesta-excel.md) | Análisis de los 19 Excel, reglas del parser y carga inicial. |
| [05-api.md](05-api.md) | Endpoints, parámetros, respuestas y catálogo de errores. |
| [06-ui-ux.md](06-ui-ux.md) | Dirección visual, tokens, pantallas, componentes y accesibilidad. |
| [07-autenticacion-carga.md](07-autenticacion-carga.md) | Allowlist, flujo OTP, límites, reemplazo y auditoría. |
| [08-fases-tareas.md](08-fases-tareas.md) | Fases, tareas, dependencias y criterios de aceptación. |
| [09-pruebas-despliegue-operacion.md](09-pruebas-despliegue-operacion.md) | Pruebas, despliegue, backups y operación. |

## 5. Fases

| Fase | Nombre | Resultado |
|---|---|---|
| F0 | Fundaciones | Monorepo, stack, diseño base, SQLite y `/api/health`. |
| F1 | Modelo y parser Excel | Esquema completo y lector confiable de los 19 archivos. |
| F2 | Carga inicial histórica | 19 cargas vigentes en SQLite con catálogo de hojas de Viva1A. |
| F3 | API de lectura | Empresas, hojas, versiones, registros filtrados e historial. |
| F4 | Interfaz de consulta | Inicio, selector de empresa, tarjetas de hojas, visor e historial. |
| F5 | OTP y carga web | Autorización por correo, previsualización, confirmación y reemplazo. |
| F6 | Calidad y despliegue | Seguridad, rendimiento, backups, guía de despliegue y manual. |
| F7 | Backlog | Nuevas empresas activas y exportación. |

El detalle de tareas y aceptación está en [08-fases-tareas.md](08-fases-tareas.md).

## 6. Pendientes de datos

- Lista real de autorizados: cédula, nombre y correo. Mientras tanto se usa `apps/api/src/auth/usuarios-autorizados.ts` con datos de ejemplo.
- Variables SMTP reales: host, puerto, usuario, contraseña y remitente.
- Logos oficiales y colores de las 5 empresas del Grupo1A.
- Confirmación de nombres visibles de las empresas del Grupo1A. Viva1A es la única activa.

## 7. Convenciones de documentos

- Idioma: español.
- Estados y códigos de error en mayúsculas y sin tildes.
- Fechas en ejemplos con zona `America/Bogota`.
- Los nombres de archivos, tablas, columnas y rutas se escriben en su forma real.
- Cada tarea completada se marca con `[x]` en `08-fases-tareas.md`.
