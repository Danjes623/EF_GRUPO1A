# 05 - API

## 1. Convenciones

- Base: `/api`.
- Formato: JSON UTF-8.
- Fechas: ISO 8601 UTC en respuestas; la UI presenta hora de Bogotá.
- Validación de entrada y salida con Zod.
- Errores uniformes:

```json
{
  "error": {
    "codigo": "CODIGO_ERROR",
    "mensaje": "Mensaje legible para la persona.",
    "detalles": {}
  }
}
```

- Paginación: `page` desde 1, `pageSize` entre 1 y 100 (50 por defecto).
- Respuesta paginada:

```json
{
  "items": [],
  "paginacion": { "page": 1, "pageSize": 50, "total": 139, "totalPaginas": 3 }
}
```

- Consulta pública: todos los `GET` de lectura no requieren autenticación.
- Escritura de cargas: requiere cookie `autorizacion_carga` y autorización del flujo OTP.

## 2. Resumen de endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/health` | No | Estado de API y SQLite. |
| GET | `/api/empresas` | No | Lista de empresas para inicio. |
| GET | `/api/empresas/:slug/resumen` | No | Resumen de empresa activa: versión vigente, totales y última carga. |
| GET | `/api/empresas/:slug/hojas` | No | Catálogo de hojas de la empresa con conteo de la versión más reciente. |
| GET | `/api/empresas/:slug/hojas/:hoja/versiones` | No | Versiones vigentes donde existe la hoja. |
| GET | `/api/empresas/:slug/hojas/:hoja/registros` | No | Registros paginados de la hoja con filtros y búsqueda. |
| GET | `/api/empresas/:slug/registros/:id` | No | Detalle de un registro. |
| GET | `/api/empresas/:slug/historial` | No | Historial de cargas de la empresa. |
| POST | `/api/cargas/otp/solicitar` | No | Solicita código OTP por cédula. |
| POST | `/api/cargas/otp/verificar` | No | Verifica código y crea autorización de carga. |
| GET | `/api/cargas/autorizacion` | Cookie | Consulta si la autorización de carga sigue vigente. |
| POST | `/api/cargas/previsualizar` | Cookie | Sube archivo, valida y devuelve previsualización. |
| POST | `/api/cargas/confirmar` | Cookie | Confirma la carga o el reemplazo. |
| POST | `/api/cargas/cancelar` | Cookie | Descarta la previsualización vigente. |

## 3. Endpoints de lectura

### 3.1 `GET /api/health`

Respuesta 200:

```json
{
  "estado": "ok",
  "baseDatos": "ok",
  "version": "0.1.0",
  "hora": "2026-12-22T15:20:00.000Z"
}
```

Si SQLite falla: 503 con `estado: "degradado"` y detalle.

### 3.2 `GET /api/empresas`

Respuesta 200:

```json
{
  "empresas": [
    {
      "slug": "viva1a",
      "nombre": "Viva1A",
      "logoArchivo": "/logos/viva1a.svg",
      "logoAlt": "Logo de Viva1A",
      "activa": true,
      "orden": 1,
      "proximamente": false,
      "resumen": {
        "versionVigente": "V872026",
        "fechaUltimaCarga": "2026-12-22T15:20:00.000Z",
        "totalRegistros": 669,
        "totalVersiones": 19,
        "totalHojas": 4
      }
    },
    {
      "slug": "empresa-2",
      "nombre": "Empresa 2",
      "logoArchivo": "/logos/empresa-2.svg",
      "logoAlt": "Logo de Empresa 2",
      "activa": false,
      "orden": 2,
      "proximamente": true,
      "resumen": null
    }
  ]
}
```

### 3.3 `GET /api/empresas/:slug/resumen`

Respuesta 200 para empresa activa:

```json
{
  "empresa": { "slug": "viva1a", "nombre": "Viva1A" },
  "versionVigente": "V872026",
  "fechaUltimaCarga": "2026-12-22T15:20:00.000Z",
  "ultimaCarga": {
    "idCarga": "C-000019",
    "version": "V872026",
    "fechaCarga": "2026-12-22T15:20:00.000Z",
    "usuarioNombre": "Sistema (carga inicial)"
  },
  "totalVersiones": 19,
  "totalRegistrosVersionVigente": 669,
  "hojas": 4
}
```

Errores: `404 EMPRESA_NO_ENCONTRADA`, `409 EMPRESA_PROXIMAMENTE` si la empresa no está activa.

### 3.4 `GET /api/empresas/:slug/hojas`

Respuesta 200:

```json
{
  "empresa": { "slug": "viva1a", "nombre": "Viva1A" },
  "versionVigente": "V872026",
  "hojas": [
    {
      "id": 1,
      "slug": "regionales",
      "nombreHoja": "EF - REGIONALES",
      "etiqueta": "Regionales",
      "orden": 1,
      "existeEnVersionVigente": true,
      "registrosVersionVigente": 139,
      "ultimaVersion": "V872026",
      "columnasFiltro": ["sucursal", "proyecto", "area_negocio", "porcentaje"]
    },
    {
      "id": 2,
      "slug": "proceso-especiales",
      "nombreHoja": "EF - PROCESO ESPECIALES",
      "etiqueta": "Proceso Especiales",
      "orden": 2,
      "existeEnVersionVigente": true,
      "registrosVersionVigente": 138,
      "ultimaVersion": "V872026",
      "columnasFiltro": ["sucursal", "proyecto", "area_negocio", "centro_costos"]
    }
  ]
}
```

`columnasFiltro` es la lista de filtros que aplican a la hoja. La UI muestra solo filtros con valores disponibles en la versión seleccionada.

Errores: `404 EMPRESA_NO_ENCONTRADA`, `409 EMPRESA_PROXIMAMENTE`.

### 3.5 `GET /api/empresas/:slug/hojas/:hoja/versiones`

Respuesta 200:

```json
{
  "hoja": { "slug": "regionales", "etiqueta": "Regionales", "nombreHoja": "EF - REGIONALES" },
  "versionVigente": "V872026",
  "versiones": [
    { "version": "V872026", "versionNum": 872026, "idCarga": "C-000019", "fechaCarga": "2026-12-22T15:20:00.000Z", "registros": 139 },
    { "version": "V862026", "versionNum": 862026, "idCarga": "C-000018", "fechaCarga": "2026-12-22T15:20:00.000Z", "registros": 139 }
  ]
}
```

Solo devuelve cargas `vigente` que contienen la hoja. Orden descendente por `versionNum`.

Errores: `404 EMPRESA_NO_ENCONTRADA`, `404 HOJA_NO_ENCONTRADA`, `409 EMPRESA_PROXIMAMENTE`.

### 3.6 `GET /api/empresas/:slug/hojas/:hoja/registros`

Parámetros de consulta:

| Parámetro | Tipo | Descripción |
|---|---|---|
| `version` | string | Versión a consultar. Si falta, usa la versión vigente más reciente que contenga la hoja. |
| `q` | string | Búsqueda de texto en todas las columnas. Sin distinguir tildes ni mayúsculas. |
| `sucursal` | string | Código de sucursal. |
| `proyecto` | string | Código de proyecto. |
| `area` | string | Código de área. |
| `centro` | string | Código centro de costos. |
| `regional` | string | Regional. |
| `zonal` | string | Zonal. |
| `asegurador` | string | Asegurador. |
| `seccion` | string | Sección exacta. |
| `porcentajeMin` | number | Mínimo entre 0 y 1. |
| `porcentajeMax` | number | Máximo entre 0 y 1. |
| `page` | number | Página desde 1. |
| `pageSize` | number | 1 a 100. Por defecto 50. |
| `orden` | string | `fila_excel` (por defecto), `sucursal`, `proyecto`, `area`, `porcentaje`. |

Respuesta 200:

```json
{
  "hoja": { "slug": "regionales", "etiqueta": "Regionales", "nombreHoja": "EF - REGIONALES" },
  "version": "V872026",
  "registros": [
    {
      "id": 12345,
      "seccion": "REGIONAL COSTA",
      "codigoSucursal": "11010202",
      "sucursal": "SL - Calle 30",
      "codigoProyecto": "1106003",
      "proyecto": "Contrato Mutual Especialidades",
      "codigoArea": "110201",
      "areaNegocio": "Pgp-Subsidiado",
      "porcentajeEstructura": 1,
      "codigoCentroCostos": null,
      "nombreCentroCostos": null,
      "regional": null,
      "zonal": null,
      "asegurador": null,
      "observaciones": null,
      "notaFila": null,
      "filaExcel": 13
    }
  ],
  "paginacion": { "page": 1, "pageSize": 50, "total": 139, "totalPaginas": 3 },
  "facetas": {
    "sucursales": [{ "codigo": "11010202", "nombre": "SL - Calle 30", "conteo": 2 }],
    "proyectos": [{ "codigo": "1106003", "nombre": "Contrato Mutual Especialidades", "conteo": 10 }],
    "areas": [{ "codigo": "110201", "nombre": "Pgp-Subsidiado", "conteo": 40 }],
    "centros": [],
    "regionales": [],
    "zonales": [],
    "aseguradores": [],
    "secciones": [{ "nombre": "REGIONAL COSTA", "conteo": 30 }]
  }
}
```

Reglas:

- `facetas` se calcula sobre la versión y hoja, sin aplicar el filtro de la propia faceta, para permitir selección múltiple.
- `total` es el total de registros que cumplen todos los filtros.
- Si la versión no existe o no está vigente: `404 VERSION_NO_ENCONTRADA`.
- Si la versión no contiene la hoja: 200 con `registros` vacíos, `paginacion.total = 0` y `facetas` vacías.
- Orden por defecto: `fila_excel ASC`.
- Los filtros de código usan igualdad exacta. `q` usa `texto_busqueda LIKE '%' || ? || '%'`.

### 3.7 `GET /api/empresas/:slug/registros/:id`

Devuelve el registro completo con los mismos campos del listado, más `idCarga`, `version`, `versionNum`, `fechaCarga`, `textoBusqueda` y `hoja: { slug, etiqueta, nombreHoja }`. Solo registros de cargas vigentes. Error `404 REGISTRO_NO_ENCONTRADO`.

### 3.8 `GET /api/empresas/:slug/historial`

Parámetros: `page`, `pageSize`, `estado` (`vigente`, `reemplazada`, `todas`; por defecto `todas`).

Respuesta 200:

```json
{
  "items": [
    {
      "idCarga": "C-000020",
      "version": "V872026",
      "versionNum": 872026,
      "fechaCarga": "2026-12-22T20:00:00.000Z",
      "empresa": { "slug": "viva1a", "nombre": "Viva1A" },
      "usuarioNombre": "Ana Perez",
      "usuarioCedula": "***4521",
      "usuarioCorreo": "a***@grupo1a.com",
      "origen": "web",
      "estado": "vigente",
      "reemplazaA": "C-000019",
      "reemplazadaPor": null,
      "totalRegistros": 670,
      "totalHojasImportadas": 4,
      "totalHojasOmitidas": 0
    },
    {
      "idCarga": "C-000019",
      "version": "V872026",
      "versionNum": 872026,
      "fechaCarga": "2026-12-22T15:20:00.000Z",
      "empresa": { "slug": "viva1a", "nombre": "Viva1A" },
      "usuarioNombre": "Sistema (carga inicial)",
      "usuarioCedula": "SISTEMA",
      "usuarioCorreo": "sistema@grupo1a.local",
      "origen": "inicial",
      "estado": "reemplazada",
      "reemplazaA": null,
      "reemplazadaPor": "C-000020",
      "totalRegistros": 669,
      "totalHojasImportadas": 4,
      "totalHojasOmitidas": 0
    }
  ],
  "paginacion": { "page": 1, "pageSize": 20, "total": 20, "totalPaginas": 1 }
}
```

Cédula y correo se enmascaran en la respuesta pública. El historial se ordena por `fecha_carga DESC`.

## 4. Endpoints de carga

### 4.1 `POST /api/cargas/otp/solicitar`

Body:

```json
{ "cedula": "12345678", "empresaSlug": "viva1a" }
```

Respuesta 200:

```json
{
  "mensaje": "Si la cédula está autorizada, se envió un código al correo registrado.",
  "expiraEnSegundos": 600,
  "reenvioDisponibleEnSegundos": 0,
  "correoEnmascarado": "a***@grupo1a.com"
}
```

Reglas:

- La cédula se normaliza: solo dígitos, sin puntos ni espacios.
- Si la cédula no está en la allowlist: responder 403 `NO_AUTORIZADO` con mensaje `La cédula no está autorizada para cargar archivos.`. Decisión de UX interna: mensaje explícito (no revela el correo).
- Si la empresa no está activa: `409 EMPRESA_PROXIMAMENTE`.
- Si existe un código vigente y no han pasado `OTP_REENVIO_SEGUNDOS`: `429 REENVIO_EN_ESPERA` con `reintentarEnSegundos`.
- Máximo `OTP_MAX_SOLICITUDES_HORA` por cédula en la última hora: `429 DEMASIADAS_SOLICITUDES`.
- Genera código numérico de 6 dígitos con `crypto.randomInt(0, 1000000)` y lo formatea con ceros a la izquierda.
- Guarda solo hash `SHA-256(sal + cedula + codigo)`.
- Invalida códigos vigentes anteriores de la misma cédula.
- Envía correo con asunto `Código de autorización - Estructura Financiera Grupo1A`. El correo indica vigencia de 10 minutos y que no comparta el código.
- Registra evento `OTP_SOLICITADO`.

### 4.2 `POST /api/cargas/otp/verificar`

Body:

```json
{ "cedula": "12345678", "codigo": "042817", "empresaSlug": "viva1a" }
```

Respuesta 200:

```json
{
  "autorizado": true,
  "expiraEnSegundos": 600,
  "empresa": { "slug": "viva1a", "nombre": "Viva1A" }
}
```

Reglas:

- Verifica código no usado, no invalidado y no expirado.
- Incrementa `intentos` en cada fallo. Al llegar a `OTP_MAX_INTENTOS`, invalida el código y responde `429 CODIGO_BLOQUEADO`.
- Código incorrecto: `400 CODIGO_INVALIDO`.
- Código expirado: `410 CODIGO_EXPIRADO`.
- Al verificar: marca `usado_en`, crea token aleatorio de 32 bytes, guarda su hash en `autorizaciones_carga` con vigencia `AUTORIZACION_CARGA_MINUTOS` (10 min), envía cookie `autorizacion_carga`:
  - `HttpOnly`
  - `SameSite=Strict`
  - `Path=/api/cargas`
  - `Secure` en producción con HTTPS
  - `Max-Age=600`
- Registra `OTP_VERIFICADO` o `OTP_FALLIDO`.

### 4.3 `GET /api/cargas/autorizacion`

Requiere cookie. Respuesta 200:

```json
{
  "vigente": true,
  "expiraEnSegundos": 540,
  "cedula": "12345678",
  "empresa": { "slug": "viva1a", "nombre": "Viva1A" }
}
```

Sin cookie o expirada: `401 AUTORIZACION_REQUERIDA`.

### 4.4 `POST /api/cargas/previsualizar`

Requiere cookie `autorizacion_carga` vigente.

Contenido: `multipart/form-data` con campo `archivo` (`.xlsx`) y campo `empresaSlug`.

Respuesta 200: mismo objeto de previsualización descrito en `04-ingesta-excel.md` sección 4.7.

Reglas:

- Consume tamaño máximo y tipo.
- No modifica datos.
- Guarda archivo en `data/tmp/` y fila en `cargas_pendientes`.
- Si la versión ya existe vigente, `requiereReemplazo: true`.
- Cada autorización puede previsualizar varios archivos hasta confirmar uno o expirar.
- La autorización se marca usada al confirmar.
- Registra `CARGA_PREVISUALIZADA` o `CARGA_RECHAZADA`.

Errores: catálogo de ingesta de `04-ingesta-excel.md` y `401 AUTORIZACION_REQUERIDA`.

### 4.5 `POST /api/cargas/confirmar`

Requiere cookie. Body:

```json
{
  "validacionId": "uuid",
  "reemplazar": true
}
```

Respuesta 201:

```json
{
  "carga": {
    "idCarga": "C-000020",
    "empresa": { "slug": "viva1a", "nombre": "Viva1A" },
    "version": "V872026",
    "fechaCarga": "2026-12-22T20:00:00.000Z",
    "usuarioNombre": "Ana Perez",
    "origen": "web",
    "estado": "vigente",
    "reemplazo": true,
    "reemplazaA": "C-000019",
    "totalRegistros": 669,
    "totalHojasImportadas": 4,
    "totalHojasOmitidas": 0
  },
  "hojas": [
    { "slug": "regionales", "etiqueta": "Regionales", "registros": 139 },
    { "slug": "proceso-especiales", "etiqueta": "Proceso Especiales", "registros": 138 },
    { "slug": "proyectos-marcha", "etiqueta": "Proyectos Marcha", "registros": 3 },
    { "slug": "cuentas-medicas", "etiqueta": "Cuentas Médicas", "registros": 389 }
  ]
}
```

Errores:

- `401 AUTORIZACION_REQUERIDA`
- `410 PREVISUALIZACION_EXPIRADA`
- `403 VALIDACION_AJENA` si la validación pertenece a otra cédula
- `409 VERSION_EXISTENTE` con `detalles: { idCargaVigente, fechaCarga, requiereConfirmacion: true }`
- `409 ARCHIVO_DUPLICADO`
- `422 ERROR_ESTRUCTURA`

Al confirmar se marca la autorización como usada. La persona debe solicitar nuevo OTP para otra carga.

### 4.6 `POST /api/cargas/cancelar`

Body: `{ "validacionId": "uuid" }`. Borra la previsualización y archivo temporal. Respuesta 200 `{ "cancelada": true }`.

## 5. Catálogo de códigos de error

| Código | HTTP | Descripción |
|---|---|---|
| `SOLICITUD_INVALIDA` | 400 | Body o query inválidos según Zod. |
| `NO_AUTORIZADO` | 403 | Cédula fuera de la allowlist. |
| `EMPRESA_NO_ENCONTRADA` | 404 | Slug de empresa inexistente. |
| `EMPRESA_PROXIMAMENTE` | 409 | Empresa inactiva. |
| `HOJA_NO_ENCONTRADA` | 404 | Slug de hoja inexistente o inactiva. |
| `VERSION_NO_ENCONTRADA` | 404 | Versión inexistente o no vigente. |
| `REGISTRO_NO_ENCONTRADO` | 404 | Registro inexistente o de carga no vigente. |
| `CODIGO_INVALIDO` | 400 | Código OTP incorrecto. |
| `CODIGO_EXPIRADO` | 410 | Código OTP vencido. |
| `CODIGO_BLOQUEADO` | 429 | Código bloqueado por intentos. |
| `REENVIO_EN_ESPERA` | 429 | Debe esperar para pedir otro código. |
| `DEMASIADAS_SOLICITUDES` | 429 | Límite por hora alcanzado. |
| `AUTORIZACION_REQUERIDA` | 401 | Cookie ausente o expirada. |
| `PREVISUALIZACION_EXPIRADA` | 410 | Validación vencida o consumida. |
| `VALIDACION_AJENA` | 403 | Validación de otra persona. |
| `VERSION_EXISTENTE` | 409 | Versión vigente duplicada sin confirmar reemplazo. |
| `ARCHIVO_DUPLICADO` | 409 | Mismo archivo ya vigente. |
| `ERROR_INTERNO` | 500 | Error no controlado. Se registra en log sin datos sensibles. |

## 6. Encabezados HTTP y CORS

- `CORS` restringido a `WEB_ORIGIN`. Credenciales permitidas para la cookie de carga.
- `helmet` habilitado con CSP compatible con Vite en desarrollo.
- `@fastify/rate-limit` global suave y límites estrictos en rutas OTP y carga.
- `@fastify/cookie` para la cookie de autorización.
- `@fastify/multipart` con `limits.fileSize = MAX_ARCHIVO_MB * 1024 * 1024` y un solo archivo por solicitud.
- `X-Request-Id` en cada respuesta para trazabilidad en logs.
