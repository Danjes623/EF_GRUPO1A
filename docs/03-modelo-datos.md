# 03 - Modelo de datos

## 1. Motor y archivo

- Motor: SQLite mediante `node:sqlite` (`DatabaseSync`).
- Archivo: `data/estructura-financiera.sqlite`.
- Migraciones: `db/app/001_esquema_inicial.sql`, `db/app/002_otp_y_auditoria.sql`, etc.
- Tabla de control `migraciones_aplicadas (version TEXT PRIMARY KEY, aplicada_en TEXT NOT NULL)`.
- Todo acceso usa sentencias preparadas con parámetros enlazados.
- `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`.

## 2. Diagrama entidad-relación

```
empresas 1 ─── N tipos_hoja
empresas 1 ─── N cargas 1 ─── N hojas_carga
cargas   1 ─── N estructura_registros
tipos_hoja 1 ─── N estructura_registros
cargas   1 ─── N notas_hoja
cargas   1 ─── N eventos_carga
cargas   1 ─── N filas_excel
tipos_hoja 1 ─── N filas_excel

otp_codigos (independiente, se relaciona por cedula)
autorizaciones_carga (independiente, se relaciona por cedula)
```

## 3. Tablas

### 3.1 `empresas`

| Columna | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK AUTOINCREMENT | Identificador interno. |
| `slug` | TEXT | NOT NULL UNIQUE | Identificador URL, por ejemplo `viva1a`. |
| `nombre` | TEXT | NOT NULL | Nombre visible, por ejemplo `Viva1A`. |
| `logo_archivo` | TEXT | NOT NULL | Ruta relativa del logo placeholder o real. |
| `logo_alt` | TEXT | NOT NULL | Texto alternativo accesible. |
| `activa` | INTEGER | NOT NULL DEFAULT 0 CHECK IN (0,1) | 1 permite explorar y cargar. |
| `orden` | INTEGER | NOT NULL | Orden en la vista de inicio. |
| `creada_en` | TEXT | NOT NULL | Fecha ISO UTC. |

Seed inicial:

| slug | nombre | activa | orden |
|---|---|---|---|
| `viva1a` | Viva1A | 1 | 1 |
| `empresa-2` | Empresa 2 | 0 | 2 |
| `empresa-3` | Empresa 3 | 0 | 3 |
| `empresa-4` | Empresa 4 | 0 | 4 |
| `empresa-5` | Empresa 5 | 0 | 5 |

Los nombres y logos de las empresas 2 a 5 se reemplazan cuando el cliente los suministre.

### 3.2 `tipos_hoja` (catálogo de hojas por empresa)

| Columna | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK AUTOINCREMENT | Identificador interno. |
| `empresa_id` | INTEGER | NOT NULL FK empresas(id) | Empresa dueña del catálogo. |
| `nombre_hoja` | TEXT | NOT NULL | Nombre exacto de la hoja en el Excel, por ejemplo `EF - REGIONALES`. |
| `etiqueta` | TEXT | NOT NULL | Nombre visible sin prefijo, por ejemplo `Regionales`. |
| `slug` | TEXT | NOT NULL | Identificador URL, por ejemplo `regionales`. |
| `orden` | INTEGER | NOT NULL | Orden estable en la interfaz. |
| `activo` | INTEGER | NOT NULL DEFAULT 1 | 0 oculta la tarjeta sin borrar historial. |
| `creado_en` | TEXT | NOT NULL | Fecha ISO UTC. |

Restricciones:

- `UNIQUE (empresa_id, nombre_hoja)`
- `UNIQUE (empresa_id, slug)`

Reglas:

- Se crea al importar la primera carga de una empresa.
- El orden se asigna por primera aparición en la carga más antigua.
- Si una carga futura trae una hoja visible `EF - *` nueva, se inserta al final.
- Las hojas omitidas por ser ocultas o por no empezar con `EF - ` no entran al catálogo.

### 3.3 `cargas`

| Columna | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id_carga` | TEXT | PK | Formato `C-000001`. |
| `empresa_id` | INTEGER | NOT NULL FK empresas(id) | Empresa a la que pertenece la carga. |
| `version` | TEXT | NOT NULL | Versión normalizada, por ejemplo `V872026`. |
| `version_num` | INTEGER | NOT NULL | Número de versión, por ejemplo `872026`. |
| `fecha_carga` | TEXT | NOT NULL | Fecha y hora UTC ISO 8601. |
| `fecha_carga_bogota` | TEXT | NOT NULL | Texto local para reportes, por ejemplo `2026-12-22 10:20`. |
| `archivo_nombre` | TEXT | NOT NULL | Nombre original saneado. |
| `archivo_hash` | TEXT | NOT NULL | SHA-256 del archivo. |
| `archivo_ruta` | TEXT | NOT NULL | Ruta relativa dentro de `data/archivos/`. |
| `archivo_bytes` | INTEGER | NOT NULL | Tamaño del archivo. |
| `usuario_cedula` | TEXT | NOT NULL | Cédula del autor. `SISTEMA` en carga inicial. |
| `usuario_nombre` | TEXT | NOT NULL | Nombre del autor. `Sistema (carga inicial)` en carga inicial. |
| `usuario_correo` | TEXT | NOT NULL | Correo del autor. `sistema@grupo1a.local` en carga inicial. |
| `origen` | TEXT | NOT NULL CHECK IN ('web','inicial') | Origen de la carga. |
| `estado` | TEXT | NOT NULL CHECK IN ('vigente','reemplazada') | Estado de la carga. |
| `reemplaza_a` | TEXT | NULL FK cargas(id_carga) | ID de la carga reemplazada, si aplica. |
| `reemplazada_por` | TEXT | NULL FK cargas(id_carga) | ID de la carga que la reemplazó. |
| `reemplazada_en` | TEXT | NULL | Fecha UTC del reemplazo. |
| `total_registros` | INTEGER | NOT NULL DEFAULT 0 | Total de registros guardados. |
| `total_hojas_importadas` | INTEGER | NOT NULL DEFAULT 0 | Hojas importadas. |
| `total_hojas_omitidas` | INTEGER | NOT NULL DEFAULT 0 | Hojas omitidas. |
| `resumen_json` | TEXT | NOT NULL | Conteos y advertencias por hoja en JSON. |

Restricciones e índices:

```sql
CREATE UNIQUE INDEX ux_cargas_vigente_empresa_version
  ON cargas (empresa_id, version)
  WHERE estado = 'vigente';

CREATE INDEX ix_cargas_empresa_fecha
  ON cargas (empresa_id, fecha_carga DESC);

CREATE INDEX ix_cargas_empresa_version_num
  ON cargas (empresa_id, version_num DESC);
```

Regla: una empresa solo puede tener una carga `vigente` por `version`. Las cargas `reemplazada` no bloquean una nueva carga de la misma versión.

Generación de `id_carga`: leer el máximo numérico de `cargas.id_carga`, sumar 1 y formatear `C-` + 6 dígitos. Se calcula dentro de la transacción de confirmación.

### 3.4 `hojas_carga`

| Columna | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK AUTOINCREMENT | Identificador interno. |
| `id_carga` | TEXT | NOT NULL FK cargas(id_carga) ON DELETE CASCADE | Carga a la que pertenece. |
| `tipo_hoja_id` | INTEGER | NULL FK tipos_hoja(id) | Catálogo al que pertenece. NULL si fue omitida. |
| `nombre_hoja` | TEXT | NOT NULL | Nombre exacto en el Excel. |
| `orden_excel` | INTEGER | NOT NULL | Posición de la hoja en el libro. |
| `estado` | TEXT | NOT NULL CHECK IN ('importada','omitida') | Resultado de la hoja. |
| `motivo_omision` | TEXT | NULL | `OCULTA`, `NO_EF`, `SIN_ENCABEZADO`. |
| `fila_encabezado` | INTEGER | NULL | Fila detectada del encabezado. |
| `total_filas` | INTEGER | NOT NULL DEFAULT 0 | Filas de datos importadas. |
| `total_secciones` | INTEGER | NOT NULL DEFAULT 0 | Secciones detectadas. |
| `total_notas` | INTEGER | NOT NULL DEFAULT 0 | Notas registradas. |
| `advertencias_json` | TEXT | NULL | Advertencias de la hoja. |

Índice: `UNIQUE (id_carga, nombre_hoja)`.

### 3.5 `estructura_registros`

Tabla única para todos los tipos de hoja.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | Identificador interno. |
| `id_carga` | TEXT NOT NULL FK cargas(id_carga) | Carga dueña del registro. |
| `empresa_id` | INTEGER NOT NULL FK empresas(id) | Empresa para filtrar sin unir cargas. |
| `tipo_hoja_id` | INTEGER NOT NULL FK tipos_hoja(id) | Hoja del catálogo. |
| `seccion` | TEXT NULL | Sección vigente, por ejemplo `REGIONAL COSTA`. |
| `codigo_sucursal` | TEXT NULL | Código de sucursal como texto. |
| `sucursal` | TEXT NULL | Nombre de sucursal. |
| `codigo_proyecto` | TEXT NULL | Código de proyecto como texto. |
| `proyecto` | TEXT NULL | Nombre de proyecto. |
| `codigo_area` | TEXT NULL | Código de área como texto. |
| `area_negocio` | TEXT NULL | Nombre del área de negocio. |
| `porcentaje_estructura` | REAL NULL | Valor numérico entre 0 y 1. |
| `codigo_centro_costos` | TEXT NULL | Código centro de costos. |
| `nombre_centro_costos` | TEXT NULL | Nombre centro de costos. |
| `regional` | TEXT NULL | Regional en Cuentas Médicas. |
| `zonal` | TEXT NULL | Zonal en Cuentas Médicas. |
| `asegurador` | TEXT NULL | Asegurador en Cuentas Médicas. |
| `observaciones` | TEXT NULL | Observaciones de la fila. |
| `nota_fila` | TEXT NULL | Texto libre de columna A u otra anotación de la fila. |
| `fila_excel` | INTEGER NOT NULL | Número de fila original en Excel. |
| `texto_busqueda` | TEXT NOT NULL | Concatenación normalizada sin tildes y en minúsculas. |

Índices:

```sql
CREATE INDEX ix_reg_carga ON estructura_registros (id_carga);
CREATE INDEX ix_reg_carga_tipo ON estructura_registros (id_carga, tipo_hoja_id);
CREATE INDEX ix_reg_empresa_tipo ON estructura_registros (empresa_id, tipo_hoja_id);
CREATE INDEX ix_reg_sucursal ON estructura_registros (codigo_sucursal);
CREATE INDEX ix_reg_proyecto ON estructura_registros (codigo_proyecto);
CREATE INDEX ix_reg_area ON estructura_registros (codigo_area);
CREATE INDEX ix_reg_centro ON estructura_registros (codigo_centro_costos);
CREATE INDEX ix_reg_regional ON estructura_registros (regional);
CREATE INDEX ix_reg_zonal ON estructura_registros (zonal);
CREATE INDEX ix_reg_asegurador ON estructura_registros (asegurador);
CREATE INDEX ix_reg_fila ON estructura_registros (id_carga, tipo_hoja_id, fila_excel);
```

Notas:

- `texto_busqueda` se calcula en la API al importar: minúsculas, sin tildes, espacios colapsados, concatenando todos los campos de texto y códigos.
- Los registros de cargas reemplazadas se conservan. Las consultas siempre unen `cargas` y filtran `c.estado = 'vigente'`.
- No se exponen `id_carga` ni `fila_excel` como datos editables.

### 3.6 `notas_hoja`

Guarda filas de texto que no son sección ni registro de datos, para no perder información.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | Identificador. |
| `id_carga` | TEXT NOT NULL FK cargas(id_carga) | Carga. |
| `tipo_hoja_id` | INTEGER NULL FK tipos_hoja(id) | Hoja. |
| `seccion` | TEXT NULL | Sección vigente. |
| `fila_excel` | INTEGER NOT NULL | Fila original. |
| `texto` | TEXT NOT NULL | Contenido de la nota. |

### 3.7 `cargas_pendientes`

Previsualizaciones a la espera de confirmación.

| Columna | Tipo | Descripción |
|---|---|---|
| `validacion_id` | TEXT PK | UUID de la validación. |
| `cedula` | TEXT NOT NULL | Autor que previsualizó. |
| `empresa_id` | INTEGER NOT NULL | Empresa destino. |
| `archivo_hash` | TEXT NOT NULL | Hash del archivo. |
| `archivo_nombre` | TEXT NOT NULL | Nombre saneado. |
| `ruta_temporal` | TEXT NOT NULL | Archivo en `data/tmp`. |
| `version` | TEXT NOT NULL | Versión detectada. |
| `version_num` | INTEGER NOT NULL | Número de versión. |
| `resultado_json` | TEXT NOT NULL | Resultado normalizado del parser. |
| `advertencias_json` | TEXT NULL | Advertencias. |
| `requiere_reemplazo` | INTEGER NOT NULL DEFAULT 0 | 1 si la versión ya existe. |
| `creada_en` | TEXT NOT NULL | Fecha UTC. |
| `expira_en` | TEXT NOT NULL | Fecha UTC de expiración (15 minutos). |

### 3.8 `otp_codigos`

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | Identificador. |
| `cedula` | TEXT NOT NULL | Cédula solicitante. |
| `correo_destino` | TEXT NOT NULL | Correo registrado en allowlist. |
| `codigo_hash` | TEXT NOT NULL | SHA-256 del código con sal del entorno. |
| `creado_en` | TEXT NOT NULL | Fecha UTC. |
| `expira_en` | TEXT NOT NULL | Fecha UTC. |
| `intentos` | INTEGER NOT NULL DEFAULT 0 | Intentos fallidos. |
| `usado_en` | TEXT NULL | Fecha de uso. |
| `invalidado_en` | TEXT NULL | Fecha de invalidación por solicitud nueva. |

Índices: `(cedula, creado_en DESC)`, `(expira_en)`.

Regla: solicitar un código nuevo invalida los códigos vigentes anteriores de la misma cédula.

### 3.9 `autorizaciones_carga`

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | Identificador. |
| `token_hash` | TEXT NOT NULL UNIQUE | SHA-256 del token de cookie. |
| `cedula` | TEXT NOT NULL | Persona autorizada. |
| `empresa_id` | INTEGER NOT NULL | Empresa para la que se autorizó. |
| `creada_en` | TEXT NOT NULL | Fecha UTC. |
| `expira_en` | TEXT NOT NULL | Fecha UTC. |
| `usada_en` | TEXT NULL | Se marca al confirmar la carga. |
| `validacion_id` | TEXT NULL | Validación asociada al confirmar. |

### 3.10 `eventos_auditoria`

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | Identificador. |
| `fecha` | TEXT NOT NULL | Fecha UTC ISO 8601. |
| `evento` | TEXT NOT NULL | `OTP_SOLICITADO`, `OTP_FALLIDO`, `OTP_VERIFICADO`, `OTP_RECHAZADO`, `CARGA_PREVISUALIZADA`, `CARGA_CONFIRMADA`, `CARGA_RECHAZADA`, `REEMPLAZO_CONFIRMADO`. |
| `cedula` | TEXT NULL | Cédula relacionada. |
| `empresa_id` | INTEGER NULL | Empresa relacionada. |
| `id_carga` | TEXT NULL | Carga relacionada. |
| `version` | TEXT NULL | Versión relacionada. |
| `detalle_json` | TEXT NULL | Datos adicionales sin secretos ni código OTP. |

Índice: `(fecha DESC)`, `(id_carga)`.

### 3.11 `filas_excel`

Preserva toda fila posterior al encabezado, sin omitir ninguna.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | Identificador. |
| `id_carga` | TEXT NOT NULL FK cargas(id_carga) | Carga. |
| `tipo_hoja_id` | INTEGER NOT NULL FK tipos_hoja(id) | Hoja. |
| `fila_excel` | INTEGER NOT NULL | Número de fila original. |
| `tipo` | TEXT NOT NULL | `VACIA`, `SECCION`, `ENCABEZADO_REPETIDO`, `DATO` o `NOTA`. |
| `seccion` | TEXT NULL | Sección vigente. |
| `valores_json` | TEXT NOT NULL | Valores crudos por letra de columna, por ejemplo `{"A":"...","B":11010202}`. |

Restricción: `UNIQUE (id_carga, tipo_hoja_id, fila_excel)`. Índice `(id_carga, tipo_hoja_id, fila_excel)`.

## 4. Vista de consulta

```sql
CREATE VIEW v_registros_vigentes AS
SELECT r.*, c.version, c.version_num, c.fecha_carga, th.nombre_hoja, th.etiqueta, th.slug AS hoja_slug
FROM estructura_registros r
JOIN cargas c ON c.id_carga = r.id_carga
JOIN tipos_hoja th ON th.id = r.tipo_hoja_id
WHERE c.estado = 'vigente';
```

La API no consulta la vista directamente con SQL dinámico libre. Los repositorios agregan condiciones parametrizadas sobre `estructura_registros` unido a `cargas` vigentes.

## 5. Lógica de reemplazo de versión

Al confirmar una carga con `reemplazar: true`:

```sql
BEGIN IMMEDIATE;

-- 1. Obtener la carga vigente actual de la versión
SELECT id_carga FROM cargas
WHERE empresa_id = ? AND version = ? AND estado = 'vigente';

-- 2. Si existe y no se envió reemplazar: true, responder VERSION_EXISTENTE.

-- 3. Marcar la carga anterior como reemplazada sin referencia todavía
UPDATE cargas
SET estado = 'reemplazada',
    reemplazada_por = NULL,
    reemplazada_en = ?
WHERE id_carga = ? AND estado = 'vigente';

-- 4. Insertar la nueva carga en estado 'vigente' con reemplaza_a = id anterior
-- 5. Insertar hojas_carga, estructura_registros, notas_hoja y filas_excel

-- 6. Completar la referencia de reemplazo en la carga anterior
UPDATE cargas
SET reemplazada_por = ?
WHERE id_carga = ?;

-- 7. Registrar eventos CARGA_CONFIRMADA y REEMPLAZO_CONFIRMADO
COMMIT;
```

El índice único parcial se valida en cada sentencia, no al final. Por eso la carga anterior se marca `reemplazada` antes de insertar la nueva `vigente`. Si ocurre un error, `ROLLBACK` completo. Los registros de la carga anterior no se borran. El historial muestra la carga anterior con estado `reemplazada` y la referencia `reemplazada_por`.

## 6. Reglas de catálogo al confirmar una carga

1. Por cada hoja visible importada, buscar `tipos_hoja` por `(empresa_id, nombre_hoja)`.
2. Si no existe, insertar con `etiqueta` derivada del nombre (quitar prefijo `EF - `), `slug` normalizado y `orden` máximo + 1.
3. Si existe y estaba activa, conservar su orden.
4. Si una hoja del catálogo no aparece en la nueva versión, no se desactiva. La UI muestra estado vacío en esa versión.
5. Las hojas omitidas se guardan en `hojas_carga` con `estado='omitida'` y `motivo_omision`.

## 7. Consultas de ejemplo

Registros de una hoja en una versión con filtros combinados:

```sql
SELECT r.*
FROM estructura_registros r
JOIN cargas c ON c.id_carga = r.id_carga
WHERE c.empresa_id = ?
  AND c.estado = 'vigente'
  AND c.version = ?
  AND r.tipo_hoja_id = ?
  AND (? IS NULL OR r.codigo_sucursal = ?)
  AND (? IS NULL OR r.codigo_proyecto = ?)
  AND (? IS NULL OR r.texto_busqueda LIKE '%' || ? || '%')
ORDER BY r.fila_excel ASC
LIMIT ? OFFSET ?;
```

Conteo de registros por hoja para la versión más reciente de una empresa:

```sql
SELECT th.id, th.slug, th.etiqueta, COUNT(r.id) AS registros
FROM tipos_hoja th
LEFT JOIN estructura_registros r
  ON r.tipo_hoja_id = th.id
 AND r.id_carga = (
   SELECT c.id_carga FROM cargas c
   WHERE c.empresa_id = th.empresa_id
     AND c.estado = 'vigente'
   ORDER BY c.version_num DESC LIMIT 1
 )
WHERE th.empresa_id = ? AND th.activo = 1
GROUP BY th.id
ORDER BY th.orden;
```
