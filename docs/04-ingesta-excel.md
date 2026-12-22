# 04 - Ingesta de Excel

## 1. Inventario de archivos fuente

Carpeta: `Estructura_Financiera_ERP_Seven\ESTRUCTURA FINANCIERA\`.

| Archivo | Versión | Hojas visibles `EF - *` | Hojas omitidas |
|---|---|---|---|
| `Estructura Finanicera V632025.xlsx` | V632025 | REGIONALES, PROCESO ESPECIALES, PROYECTOS MARCHA, CUENTAS MEDICAS | — |
| `Estructura Finanicera V642025.xlsx` | V642025 | 4 | — |
| `Estructura Finanicera V662025.xlsx` | V662025 | 4 | — |
| `Estructura Finanicera V672025.xlsx` | V672025 | 4 | — |
| `Estructura Finanicera V682025.xlsx` | V682025 | 4 | — |
| `Estructura Finanicera V692025.xlsx` | V692025 | 4 | — |
| `Estructura Finanicera V702025.xlsx` | V702025 | 4 | — |
| `Estructura Finanicera V712025.xlsx` | V712025 | 4 | — |
| `Estructura Finanicera V722025.xlsx` | V722025 | 4 | — |
| `Estructura Finanicera V732025.xlsx` | V732025 | 4 | — |
| `Estructura Finanicera V742025.xlsx` | V742025 | 4 | — |
| `Estructura Finanicera V752025.xlsx` | V752025 | 4 | `Hoja1` visible, omitida por nombre `NO_EF` |
| `Estructura Finanicera V782026.xlsx` | V782026 | 4 | `Hoja1` oculta, `OCULTA` |
| `Estructura Finanicera V802026.xlsx` | V802026 | 4 | `Hoja1` oculta |
| `Estructura Finanicera V832026.xlsx` | V832026 | 4 | `Hoja1` oculta |
| `Estructura Finanicera V842026.xlsx` | V842026 | 4 | `Hoja1` oculta |
| `Estructura Finanicera V852026.xlsx` | V852026 | 4 | `Hoja1` oculta |
| `Estructura Finanicera V862026.xlsx` | V862026 | 4 | `Hoja1` oculta |
| `Estructura Finanicera V872026.xlsx` | V872026 | 4 | `Hoja1` oculta |

Versiones faltantes en la secuencia (no existen archivos): V652025, V772025, V792026, V812026. No se generan registros para versiones inexistentes.

## 2. Conteo preliminar de filas de datos

Conteo obtenido al analizar los archivos con expansión de celdas combinadas y detección de filas con al menos un código numérico. Los valores son referencia para las pruebas del parser; el parser definitivo debe reproducir estos totales o documentar la diferencia.

| Versión | Regionales | Proceso Especiales | Proyectos Marcha | Cuentas Médicas | Total |
|---|---:|---:|---:|---:|---:|
| V632025 | 134 | 41 | 3 | 318 | 496 |
| V642025 | 134 | 53 | 3 | 318 | 508 |
| V662025 | 133 | 50 | 4 | 318 | 505 |
| V672025 | 133 | 55 | 3 | 318 | 509 |
| V682025 | 133 | 55 | 3 | 318 | 509 |
| V692025 | 128 | 55 | 3 | 318 | 504 |
| V702025 | 129 | 55 | 3 | 318 | 505 |
| V712025 | 129 | 56 | 3 | 318 | 506 |
| V722025 | 130 | 56 | 3 | 318 | 507 |
| V732025 | 130 | 63 | 2 | 318 | 513 |
| V742025 | 130 | 63 | 2 | 318 | 513 |
| V752025 | 130 | 69 | 2 | 318 | 519 |
| V782026 | 131 | 86 | 2 | 331 | 550 |
| V802026 | 132 | 133 | 2 | 383 | 650 |
| V832026 | 134 | 136 | 8 | 389 | 667 |
| V842026 | 134 | 137 | 8 | 389 | 668 |
| V852026 | 134 | 137 | 8 | 389 | 668 |
| V862026 | 139 | 137 | 3 | 389 | 668 |
| V872026 | 139 | 138 | 3 | 389 | 669 |
| **Total** | **2.516** | **1.575** | **68** | **6.475** | **10.634** |

## 3. Estructura de las hojas

### 3.1 `EF - REGIONALES`

- Encabezado: fila 9, columnas B a H.
- Datos desde fila 11.
- Columnas:

| Columna Excel | Encabezado | Campo |
|---|---|---|
| B | `CODIGOS DE SUCURSALES` | `codigo_sucursal` |
| C | `SUCURSALES` | `sucursal` |
| D | `CODIGOS DE PROYECTOS` | `codigo_proyecto` |
| E | `PROYECTOS` | `proyecto` |
| F | `CODIGOS DE AREAS` | `codigo_area` |
| G | `AREAS DE NEGOCIOS` | `area_negocio` |
| H | `% DE ESTRUCTURAS` | `porcentaje_estructura` |

- Columna A: notas de fila, por ejemplo `Gastos y costos Exclusivos` en V872026.
- Filas de sección con texto combinado en B:H, por ejemplo `REGIONAL COSTA`, `REGIONAL NOROCCIDENTE`, `REGIONAL CENTROCCIDENTE`.
- Muchas celdas combinadas verticales comparten sucursal, proyecto, área o porcentaje entre varias filas.

### 3.2 `EF - PROCESO ESPECIALES`

- Encabezado: fila 9, columnas B a I.
- Columnas:

| Columna Excel | Encabezado | Campo |
|---|---|---|
| B | `CODIGOS DE SUCURSALES` | `codigo_sucursal` |
| C | `SUCURSALES` | `sucursal` |
| D | `CODIGOS DE PROYECTOS` | `codigo_proyecto` |
| E | `PROYECTOS` | `proyecto` |
| F | `CODIGOS DE AREAS` | `codigo_area` |
| G | `AREAS DE NEGOCIOS` | `area_negocio` |
| H | `CODIGO CENTRO DE COSTOS` | `codigo_centro_costos` |
| I | `NOMBRE CENTRO COSTOS` | `nombre_centro_costos` |

- La columna H **no** es porcentaje. Mapear por encabezado.
- Valores como `Depende del Area` se aceptan como texto en centro de costos.
- Secciones con texto combinado en B:I, por ejemplo `PROCESO IMAGENOLOGIA`, `PROCESOS ADMINISTRATIVOS`, `PROCESOS LABORATORIO`, `PROCESOS ARMADA`, `EVENTO NEPS FIEBRE AMARILLA NEPS`, `VACUNACION NACIONAL`.
- En V872026 aparece una fila de mini-encabezado repetida en fila 211: `PROYECTO | CENTRO DE COSTO | AREA NEGOCIO | DISTRIBUCION`. Se detecta y se salta.

### 3.3 `EF - PROYECTOS MARCHA`

- Encabezado: fila 9, columnas B a H.
- Columnas:

| Columna Excel | Encabezado | Campo |
|---|---|---|
| B | `CODIGOS DE SUCURSALES` | `codigo_sucursal` |
| C | `SUCURSALES` | `sucursal` |
| D | `CODIGOS DE PROYECTOS` | `codigo_proyecto` |
| E | `PROYECTOS` | `proyecto` |
| F | `CODIGOS DE AREAS` | `codigo_area` |
| G | `AREAS DE NEGOCIOS` | `area_negocio` |
| H | `%DE ESTRUCTURAS` | `porcentaje_estructura` |

- Variante de encabezado sin espacio: `%DE ESTRUCTURAS`.

### 3.4 `EF - CUENTAS MEDICAS`

- Encabezado: fila 10, columnas J a S.
- Datos desde fila 11.
- Columnas:

| Columna Excel | Encabezado | Campo |
|---|---|---|
| J | `CODIGOS DE SUCURSALES` | `codigo_sucursal` |
| K | `SUCURSALES` | `sucursal` |
| L | `CODIGOS DE PROYECTOS` | `codigo_proyecto` |
| M | `PROYECTOS` | `proyecto` |
| N | `CODIGOS DE AREAS` | `codigo_area` |
| O | `AREAS DE NEGOCIOS` | `area_negocio` |
| P | `Regional` | `regional` |
| Q | `Zonal` | `zonal` |
| R | `Asegurador` | `asegurador` |
| S | `OBSERVACIONES` | `observaciones` |

- Filas de sección combinadas en J:S, por ejemplo `PROCESO IMAGENOLOGIA/CUENTAS MEDICAS`, `PROCESO ESPECIAL/NORTE NEPS Y MUTUAL/CUENTAS `, `PROYECTOS PARTICULARES`.
- Fila 372 en V872026 tiene combinación J372:O372 con texto de sección y no genera registro.
- En versiones nuevas el bloque final de datos puede no traer regional, zonal ni asegurador.

### 3.5 `Hoja1` (omitida)

- Visible en V752025, oculta desde V782026.
- Contiene 5 filas de `Neps Fiebre Amarilla`.
- Encabezado en fila 1, columnas A a H, layout parecido a Proceso Especiales.
- Decisión: se omite siempre. Motivo en V752025: `NO_EF`. Motivo desde V782026: `OCULTA`.
- No entra al catálogo de hojas ni a los registros.

## 4. Reglas del parser

### 4.1 Validaciones del archivo

1. Extensión `.xlsx`. Rechazar `.xls`, `.xlsm`, `.csv` y otros.
2. Tamaño máximo `MAX_ARCHIVO_MB` (10 MB por defecto).
3. Firma ZIP válida con entradas `xl/workbook.xml`. Rechazar archivos corruptos o encriptados.
4. Nombre de archivo con versión que cumpla `/(?:^|[^A-Z0-9])V(\d{6})(?:[^0-9]|$)/i`. Extraer `version = "V" + dígitos` y `version_num = Number(dígitos)`.
5. Si el nombre no contiene versión válida, error `VERSION_NO_DETECTADA`.
6. Caracteres permitidos en el nombre saneado: letras, números, espacio, punto, guion y guion bajo.
7. El archivo se identifica con SHA-256. Si el mismo hash ya está vigente en la misma empresa y versión, error `ARCHIVO_DUPLICADO`.

### 4.2 Selección de hojas

Para cada hoja del libro:

1. Si el nombre cumple el patrón `HojaN` (por ejemplo `Hoja1`, sin distinguir mayúsculas): omitir. Motivo `OCULTA` si `state` es `hidden` o `veryHidden`; `NO_EF` si está visible.
2. Cualquier otra hoja se importa, esté visible u oculta.
3. Buscar encabezado en las primeras 20 filas buscando `CODIGOS DE SUCURSALES` normalizado.
4. Si una hoja importable no tiene encabezado válido ni campos mínimos, la carga se rechaza con `HOJA_INVALIDA` para no perder datos.
5. Si el libro no tiene ninguna hoja importable, rechazar con `SIN_HOJAS_VALIDAS`.
6. El selector muestra solo 4 hojas: `EF - REGIONALES`, `EF - PROCESO ESPECIALES`, `EF - PROYECTOS MARCHA`, `EF - CUENTAS MEDICAS`.

### 4.3 Detección de encabezado y mapa de columnas

1. Normalizar textos de encabezado: mayúsculas, sin tildes, espacios colapsados, recortar.
2. Buscar fila con `CODIGOS DE SUCURSALES`.
3. Mapear cada celda de esa fila con la tabla de encabezados conocidos.
4. Encabezados conocidos:
   - `CODIGOS DE SUCURSALES` -> `codigo_sucursal`
   - `SUCURSALES` -> `sucursal`
   - `CODIGOS DE PROYECTOS` -> `codigo_proyecto`
   - `PROYECTOS` -> `proyecto`
   - `CODIGOS DE AREAS` -> `codigo_area`
   - `AREAS DE NEGOCIOS` -> `area_negocio`
   - `% DE ESTRUCTURAS` o `%DE ESTRUCTURAS` -> `porcentaje_estructura`
   - `CODIGO CENTRO DE COSTOS` -> `codigo_centro_costos`
   - `NOMBRE CENTRO COSTOS` -> `nombre_centro_costos`
   - `REGIONAL` -> `regional`
   - `ZONAL` -> `zonal`
   - `ASEGURADOR` -> `asegurador`
   - `OBSERVACIONES` -> `observaciones`
5. Encabezados desconocidos se ignoran con advertencia `COLUMNA_DESCONOCIDA`.
6. Si falta un campo mínimo (`codigo_sucursal` o `codigo_proyecto`), rechazar la hoja con `HOJA_INVALIDA`.
7. El tipo de hoja se clasifica por el nombre normalizado:
   - `EF - REGIONALES` -> `REGIONALES`
   - `EF - PROCESO ESPECIALES` -> `PROCESO_ESPECIALES`
   - `EF - PROYECTOS MARCHA` -> `PROYECTOS_MARCHA`
   - `EF - CUENTAS MEDICAS` -> `CUENTAS_MEDICAS`
   - Cualquier otra visible `EF - *` con encabezado válido -> `OTRA`, usando su nombre y su firma de columnas.

### 4.4 Expansión de celdas combinadas

1. Leer todos los rangos de `mergeCells`.
2. Para cada rango `A1:B3`, tomar el valor de la celda superior izquierda.
3. Copiar el valor a todas las celdas del rango, en filas y columnas.
4. Aplicar antes de clasificar filas.
5. Ejemplo: `B23:B25` con `11050101`, `D23:D25` con `1106001`, `H23` con `0.06`. Las filas 24 y 25 heredan sucursal, proyecto y porcentaje.

### 4.5 Clasificación de filas

Para cada fila posterior al encabezado, con celdas expandidas:

1. **Fila vacía**: sin valores en columnas mapeadas ni en A. Se ignora.
2. **Encabezado repetido**: todos los textos no vacíos pertenecen al conjunto de encabezados conocidos (`PROYECTO`, `CENTRO DE COSTO`, `AREA NEGOCIO`, `DISTRIBUCION`). Se ignora.
3. **Fila de sección**: un solo valor no vacío en el rango de columnas de datos, o todos los valores del rango son iguales por celda combinada horizontal. El texto no parece código numérico ni porcentaje. Se convierte en `seccion` vigente para las filas siguientes. No genera registro.
4. **Fila de datos**: al menos uno de `codigo_sucursal`, `codigo_proyecto`, `codigo_area` o `codigo_centro_costos` contiene un código numérico de 2 o más dígitos. Genera registro.
5. **Nota de fila**: texto en columna A u otra columna no mapeada junto a una fila de datos. Se guarda en `nota_fila` del registro.
6. **Nota suelta**: fila sin códigos y con texto que no es sección ni encabezado. Se guarda en `notas_hoja` con su `seccion` y `fila_excel`. Genera advertencia `NOTA_SUELTA`.
7. **Códigos en fila de datos**: text values o numéricos. Convertir numéricos a entero sin decimales. Recortar espacios.
8. **Fila con sección pero sin códigos**: solo actualiza `seccion`.

### 4.6 Normalización de valores

| Dato | Regla |
|---|---|
| Códigos | Texto recortado. Numérico entero -> texto sin `.0`. Conservar ceros a la izquierda si existen. |
| Textos | Recortar espacios al inicio y final. Colapsar espacios dobles internos a uno. Conservar tildes y mayúsculas originales. |
| Porcentaje | Numérico entre 0 y 1. Aceptar coma decimal en texto. Fuera de rango: advertencia `PORCENTAJE_FUERA_DE_RANGO` y guardar valor con límite 0 a 1, o rechazar según prueba. Regla: guardar y advertir. |
| Vacío | `NULL` en SQLite. |
| Caracteres de control | Eliminar saltos de línea y tabulaciones en nombres. |
| `texto_busqueda` | Minúsculas, sin tildes, espacios colapsados, concatenación de códigos y textos. |

### 4.7 Resultado de la previsualización

```json
{
  "validacionId": "uuid",
  "empresa": { "slug": "viva1a", "nombre": "Viva1A" },
  "archivo": { "nombre": "Estructura Finanicera V872026.xlsx", "bytes": 65131, "hash": "..." },
  "version": "V872026",
  "versionNum": 872026,
  "existeVersion": true,
  "requiereReemplazo": true,
  "cargaVigenteActual": { "idCarga": "C-000019", "fechaCarga": "..." },
  "hojas": [
    { "nombre": "EF - REGIONALES", "etiqueta": "Regionales", "estado": "importada", "filaEncabezado": 9, "registros": 139, "secciones": 8, "notas": 0 },
    { "nombre": "Hoja1", "estado": "omitida", "motivo": "NO_EF" }
  ],
  "totales": { "registros": 669, "hojasImportadas": 4, "hojasOmitidas": 1 },
  "advertencias": [
    { "codigo": "NOTA_SUELTA", "hoja": "EF - REGIONALES", "fila": 145, "mensaje": "Fila de nota sin código de registro." }
  ]
}
```

### 4.8 Catálogo de errores de ingesta

| Código | HTTP | Cuándo |
|---|---|---|
| `ARCHIVO_REQUERIDO` | 400 | No se envía archivo. |
| `ARCHIVO_MUY_GRANDE` | 413 | Supera `MAX_ARCHIVO_MB`. |
| `EXTENSION_NO_PERMITIDA` | 400 | No es `.xlsx`. |
| `ARCHIVO_INVALIDO` | 400 | ZIP corrupto, encriptado o sin `xl/workbook.xml`. |
| `VERSION_NO_DETECTADA` | 400 | El nombre no contiene `V\d{6}`. |
| `SIN_HOJAS_VALIDAS` | 422 | Ninguna hoja visible `EF - *` válida. |
| `HOJA_INVALIDA` | 422 | Hoja visible `EF - *` sin encabezado o campos mínimos. |
| `ARCHIVO_DUPLICADO` | 409 | Mismo hash ya vigente para empresa y versión. |
| `VERSION_EXISTENTE` | 409 | Versión vigente existe y no se envió `reemplazar: true`. |
| `PREVISUALIZACION_EXPIRADA` | 410 | `validacionId` vencido o consumido. |
| `AUTORIZACION_REQUERIDA` | 401 | Falta cookie de carga o expiró. |

## 5. Transacción de confirmación

1. Leer `cargas_pendientes` por `validacion_id`. Verificar dueño de la cédula de la cookie, empresa y vigencia.
2. Verificar cookie de autorización de carga: existe, no usada, no expirada, misma cédula y empresa.
3. Si existe versión vigente y `reemplazar` no es `true`: responder `409 VERSION_EXISTENTE` con datos de la carga vigente.
4. Abrir transacción `BEGIN IMMEDIATE`.
5. Calcular `id_carga`.
6. Insertar `cargas` en estado `vigente`.
7. Insertar o actualizar `tipos_hoja` de la empresa y enlazar `hojas_carga`.
8. Insertar `estructura_registros` y `notas_hoja`.
9. Si hay reemplazo: actualizar carga anterior a `reemplazada`, `reemplazada_por`, `reemplazada_en`.
10. Marcar `autorizaciones_carga.usada_en` y borrar la previsualización.
11. Copiar archivo temporal a `data/archivos/<hash>.xlsx` antes del commit.
12. Registrar `CARGA_CONFIRMADA` o `REEMPLAZO_CONFIRMADO` en `eventos_auditoria`.
13. `COMMIT`. Ante error: `ROLLBACK`, borrar temporales y responder error.

## 6. Carga inicial histórica

Comando:

```
pnpm importar:historicos
pnpm importar:historicos --carpeta "ESTRUCTURA FINANCIERA" --reemplazar --ver
```

Comportamiento:

1. Leer todos los `.xlsx` de la carpeta fuente.
2. Extraer versión de cada uno. Ordenar por `version_num` ascendente.
3. Para cada archivo ejecutar el mismo parser y la misma transacción de confirmación, sin OTP. Todas las filas se preservan en `filas_excel`; el catálogo activo muestra solo las 4 hojas canónicas.
4. Empresa: `viva1a`. Origen: `inicial`. Usuario: `SISTEMA`, `Sistema (carga inicial)`, `sistema@grupo1a.local`.
5. Si la versión ya está vigente y no se pasó `--reemplazar`, omitir con mensaje `OMITIDA: V632025 ya existe`.
6. Guardar copia del archivo en `data/archivos/`.
7. Al final imprimir tabla: versión, ID carga, hojas importadas, hojas omitidas, total registros, estado.
8. Código de salida 0 si todas las versiones quedan vigentes. Código distinto de 0 si falla algún archivo.

Ejecución esperada la primera vez: 19 cargas vigentes (`C-000001` a `C-000019`), 4 hojas importadas y 1 omitida en V752025 y desde V782026, total 10.634 registros según el conteo preliminar.

## 7. Pruebas del parser

1. Leer los 19 archivos reales desde `ESTRUCTURA FINANCIERA/` como fixtures de integración.
2. Comparar conteos por hoja contra la tabla de la sección 2.
3. Verificar que `Hoja1` queda omitida en V752025 (`NO_EF`) y V782026 (`OCULTA`).
4. Verificar que `EF - PROCESO ESPECIALES` mapea H como `codigo_centro_costos`.
5. Verificar expansión de `B23:B25`, `D183:D206`, `H183:H206` y similares.
6. Verificar secciones `REGIONAL COSTA` y `PROCESO IMAGENOLOGIA`.
7. Verificar fila 211 de V872026 como encabezado repetido ignorado.
8. Verificar archivos inválidos: `.xls`, nombre sin versión, ZIP dañado, hoja `EF - *` sin encabezado.
9. Verificar que la misma carga repetida no duplica registros.
10. Verificar reemplazo de versión: registros viejos conservados, nueva carga vigente, historial correcto.
