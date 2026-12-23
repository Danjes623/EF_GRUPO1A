# 09 - Pruebas, despliegue y operación

## 1. Estrategia de pruebas

| Nivel | Herramienta | Alcance |
|---|---|---|
| Unitarias | Vitest | Utilidades compartidas, normalización, versión, porcentajes, OTP, formateo. |
| Integración API | Vitest + Fastify inject + SQLite temporal | Parser, carga, reemplazo, consultas, filtros, OTP, auditoría. |
| Componentes web | Vitest + Testing Library | Inicio, empresa, visor de hoja, filtros e historial. |
| E2E | Playwright | Flujos completos de consulta y carga en Chromium y viewport móvil. |
| Accesibilidad | Playwright + axe-core / revisión manual | Contraste, foco, teclado, etiquetas. |
| Rendimiento | Prueba de carga HTTP simple | Consultas y paginación con dataset completo. |
| Seguridad | Pruebas de integración y revisión de configuración | Lista de `docs/07-autenticacion-carga.md` sección 9. |

## 2. Fixtures

- Los 19 Excel de `ESTRUCTURA FINANCIERA/` son fixtures de integración de solo lectura.
- Archivos inválidos de prueba en `apps/api/test/fixtures/`:
  - `sin-version.xlsx` (nombre sin `V######`).
  - `corrupto.xlsx` (ZIP inválido).
  - `formato-viejo.xls`.
  - `hoja-sin-encabezado.xlsx`.
  - `muy-grande.xlsx` (generado en la prueba, no versionado).
  - `valido-minimo.xlsx` (una hoja `EF - REGIONALES` con 3 filas y celdas combinadas).
- Base temporal por suite: archivo SQLite en `data/tmp/test-<uuid>.sqlite` con migraciones aplicadas y seed de empresas.

## 3. Matriz de pruebas del parser

| Caso | Entrada | Resultado esperado |
|---|---|---|
| P-01 | Los 19 archivos reales | Conteos por hoja iguales a `docs/04-ingesta-excel.md` sección 2 o diferencia justificada. |
| P-02 | V752025 | `Hoja1` omitida con motivo `NO_EF`; 4 hojas importadas. |
| P-03 | V782026 a V872026 | `Hoja1` omitida con motivo `OCULTA`; 4 hojas importadas. |
| P-04 | `EF - PROCESO ESPECIALES` | Columna H mapeada a `codigo_centro_costos`, no a porcentaje. |
| P-05 | V872026 Regionales filas 13-14 | Celdas combinadas `B13:B14`, `C13:C14`, `D13:D14`, `E13:E14`, `F13:F14`, `G13:G14`, `H13:H14` replicadas. |
| P-06 | V872026 Proceso Especiales filas 183-206 | Rangos `E183:E206`, `D183:D206`, `F183:F206`, `G183:G206`, `H183:H206` replicados. |
| P-07 | V872026 Regionales fila 11 | Sección `REGIONAL COSTA` aplicada a filas 13-14. |
| P-08 | V872026 Proceso Especiales fila 11 | Sección `PROCESO IMAGENOLOGIA` aplicada a filas 12-25. |
| P-09 | V872026 Proceso Especiales fila 211 | Fila de mini-encabezado ignorada. |
| P-10 | V872026 Proceso Especiales fila 212 | Registro con `codigo_sucursal` `"1208"`, `codigo_proyecto` `"120114"`, `proyecto` `"SERVICIO DE VACUNACION"` y `codigo_centro_costos` numérico `1` convertido a texto `"1"`. |
| P-11 | V872026 Cuentas Médicas fila 276 | Sección `PROCESO IMAGENOLOGIA/CUENTAS MEDICAS`; fila sin registro. |
| P-12 | V872026 Cuentas Médicas fila 372 | Sección `PROYECTOS PARTICULARES` con datos en filas siguientes. |
| P-13 | V872026 Regionales fila 145 | `nota_fila` con `Se debe tener presente esta estructura si no identificamos a donde va el gasto`. |
| P-14 | Texto con tildes | Búsqueda `imagenologia` encuentra `Imagenología`. |
| P-15 | Porcentaje `0.45` | Guardado `0.45`; UI muestra `45 %`. |
| P-16 | Nombre `Estructura Financiera V872026.xlsx` | Versión `V872026`, `versionNum` 872026. |
| P-17 | Nombre sin `V######` | Error `VERSION_NO_DETECTADA`. |
| P-18 | Mismo archivo dos veces | Segunda carga vigente: `ARCHIVO_DUPLICADO`. |
| P-19 | Misma versión, archivo distinto | `409 VERSION_EXISTENTE`; con `reemplazar: true` se reemplaza. |
| P-20 | Hoja `EF - REGIONALES` sin fila de encabezado | Error `HOJA_INVALIDA` y rollback. |

## 4. Matriz de pruebas de API

| Caso | Endpoint | Resultado esperado |
|---|---|---|
| A-01 | `GET /api/health` | 200 `estado: ok`. |
| A-02 | `GET /api/empresas` | 5 empresas; Viva1A activa con resumen; 4 próximas. |
| A-03 | `GET /api/empresas/viva1a/hojas` | 4 hojas ordenadas con conteo de V872026: 139, 138, 3, 389. |
| A-04 | `GET /api/empresas/viva1a/hojas/regionales/versiones` | 19 versiones en orden descendente. |
| A-05 | Registros de Regionales sin versión | Usa V872026; total 139. |
| A-06 | Registros de Regionales versión V632025 | Total 134. |
| A-07 | Filtro por sucursal `11010202` | Solo registros de esa sucursal. |
| A-08 | Filtros combinados sucursal + proyecto + área | Intersección correcta. |
| A-09 | Búsqueda `imagenologia` | Encuentra textos con `Imagenología`. |
| A-10 | Versión sin hoja (fixture mínimo) | 200 lista vacía, total 0. |
| A-11 | Empresa inactiva | 409 `EMPRESA_PROXIMAMENTE`. |
| A-12 | Hoja inexistente | 404 `HOJA_NO_ENCONTRADA`. |
| A-13 | Registro de carga reemplazada por ID | 404 `REGISTRO_NO_ENCONTRADO`. |
| A-14 | Historial | Incluye vigentes y reemplazadas; cédula y correo enmascarados. |
| A-15 | `pageSize=101` | 400 `SOLICITUD_INVALIDA`. |

## 5. Matriz de pruebas de autenticación y carga

| Caso | Acción | Resultado esperado |
|---|---|---|
| O-01 | Cédula no autorizada | 403 `NO_AUTORIZADO`; no se envía correo. |
| O-02 | Cédula autorizada | 200; código en `otp_codigos` como hash; evento `OTP_SOLICITADO`. |
| O-03 | Reenvío antes de 60 s | 429 `REENVIO_EN_ESPERA`. |
| O-04 | Sexta solicitud en una hora | 429 `DEMASIADAS_SOLICITUDES`. |
| O-05 | Solicitud nueva | Código anterior invalidado. |
| O-06 | Código incorrecto | 400 `CODIGO_INVALIDO`; incrementa intentos. |
| O-07 | 5 códigos incorrectos | 429 `CODIGO_BLOQUEADO`; código invalidado. |
| O-08 | Código expirado | 410 `CODIGO_EXPIRADO`. |
| O-09 | Código correcto | 200; cookie `HttpOnly`, `SameSite=Strict`; evento `OTP_VERIFICADO`. |
| O-10 | Reutilizar código verificado | 410 `CODIGO_EXPIRADO` o `CODIGO_INVALIDO`. |
| O-11 | Previsualizar sin cookie | 401 `AUTORIZACION_REQUERIDA`. |
| O-12 | Previsualizar archivo válido | 200 con previsualización y `validacionId`. |
| O-13 | Confirmar sin `reemplazar` con versión existente | 409 `VERSION_EXISTENTE`. |
| O-14 | Confirmar con `reemplazar: true` | 201; nueva carga vigente; anterior reemplazada; cookie usada. |
| O-15 | Confirmar dos veces misma validación | 410 `PREVISUALIZACION_EXPIRADA`. |
| O-16 | Confirmar validación de otra cédula | 403 `VALIDACION_AJENA`. |
| O-17 | Cookie tras confirmar | 401 `AUTORIZACION_REQUERIDA`. |
| O-18 | Logs de la prueba | No contienen código OTP en claro ni contraseña SMTP. |

## 6. Pruebas E2E (Playwright)

1. **Consulta básica**: inicio muestra título y botones flotantes; Viva1A despliega su resumen; abrir Regionales; cambiar a V632025; aplicar filtro `% mínimo`; abrir detalle y verificar versión.
2. **Cambio de versión**: en Regionales cambiar a V632025; total 134; hoja se mantiene.
3. **Filtros y búsqueda**: buscar texto sin tilde en Cuentas Médicas; verificar URL y fila; limpiar búsqueda o filtros restaura la tabla. Con búsqueda inexistente se muestra `No hay registros con estos filtros`.
4. **Detalle de fila**: clic o Enter en fila abre panel con `filaExcel` y trazabilidad.
5. **Navegación de hojas**: `Volver a hojas` limpia `hoja` y conserva la versión; `Cargar Excel` se muestra deshabilitado con `Próximamente`.
6. **URL profunda**: recargar URL con `hoja`, versión y filtros restaura el mismo estado.
7. **Estados simulados con mock**: versión sin hoja muestra mensaje y botón `Ver versión`; historial con carga reemplazada muestra relaciones y filtro `Reemplazadas`.
8. **Carga completa (modo log)**: botón `Cargar Excel` habilitado cuando exista la Fase 5; cédula de ejemplo; código obtenido en entorno de prueba; subir `valido-minimo.xlsx`; previsualización; confirmar; ver ID de carga y fila en historial; abrir hoja nueva.
9. **Reemplazo**: cargar versión existente con archivo distinto; aparece aviso de reemplazo; confirmar en `AlertDialog`; historial muestra anterior `Reemplazada` y nueva `Actual`; visor muestra datos nuevos.
10. **Código incorrecto**: ingresar código incorrecto; mensaje junto al campo; corregir y continuar.
11. **Archivo inválido**: subir `.xls` o nombre sin versión; mensaje claro; permite seleccionar otro archivo sin pedir nuevo OTP.
12. **Móvil 360 x 800**: inicio, empresa, hoja, drawer de filtros y drawer de detalle sin scroll horizontal de página; objetivos táctiles de 44 px.
13. **Accesibilidad visual**: sin errores de consola, contraste AA, foco visible y restauración de foco tras cerrar paneles.
14. **Reduced motion**: con `prefers-reduced-motion: reduce` la entrada usa solo opacidad y sin transformación.

## 7. Pruebas de accesibilidad

- axe-core sin violaciones críticas o serias en inicio, empresa, visor, historial y diálogo de carga.
- Navegación completa por teclado en los mismos flujos.
- Orden de foco lógico en el diálogo de carga.
- Foco visible en todos los controles.
- Contraste AA en tokens de texto y botones.
- Región `aria-live` anuncia conteo de resultados al filtrar.
- Logo placeholder de aplicación no interactivo y sin foco; sin logos de empresa en inicio.
- Tabla con encabezados semánticos.

## 8. Criterios de rendimiento

| Operación | Objetivo |
|---|---|
| `GET /api/empresas/viva1a/hojas` | < 50 ms |
| `GET registros` página de 50 | < 200 ms |
| `GET historial` página de 20 | < 50 ms |
| Primera carga de la SPA | < 2 s en red interna |
| Carga inicial de 19 archivos | < 60 s en total |
| Previsualización de un archivo | < 2 s |
| Confirmación de carga | < 3 s |

Medir con la base completa de 19 versiones en equipo de referencia. Si una consulta supera el objetivo, revisar `EXPLAIN QUERY PLAN` antes de agregar índices.

## 9. Entornos

| Entorno | Uso | Correo | Base |
|---|---|---|---|
| Desarrollo | Local | `CORREO_MODO=log` | `data/estructura-financiera.sqlite` |
| Pruebas | CI / local | `CORREO_MODO=log` | SQLite temporal |
| Producción | Servidor interno | `CORREO_MODO=smtp` obligatorio | Disco local con backup |

## 10. Despliegue en producción

### 10.1 Requisitos del servidor

- Node.js >= 22.13 LTS.
- pnpm habilitado con Corepack.
- 200 MB de disco para aplicación y datos (crece con backups).
- Proxy reverso con TLS (IIS, nginx o Caddy).
- Salida SMTP al servidor de correo corporativo (puerto 587 o 465).

### 10.2 Variables de producción

```
NODE_ENV=production
PORT=3001
HOST=127.0.0.1
WEB_ORIGIN=https://estructura.grupo1a.local

DB_PATH=C:\apps\estructura-financiera\data\estructura-financiera.sqlite
ARCHIVOS_DIR=C:\apps\estructura-financiera\data\archivos
TMP_DIR=C:\apps\estructura-financiera\data\tmp
CARPETA_EXCEL_FUENTE=C:\apps\estructura-financiera\ESTRUCTURA FINANCIERA

CORREO_MODO=smtp
SMTP_HOST=<host corporativo>
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<usuario>
SMTP_PASS=<secreto>
SMTP_FROM=Estructura Financiera <cuenta@grupo1a.com>

OTP_SAL=<cadena aleatoria larga>
MAX_ARCHIVO_MB=10
```

- `OTP_SAL` se genera con `openssl rand -hex 32` o equivalente y no se versiona.
- La API falla al arrancar si `NODE_ENV=production` y `CORREO_MODO` no es `smtp` o faltan variables SMTP.

### 10.3 Pasos de despliegue

1. Copiar repositorio o build al servidor.
2. `pnpm install --frozen-lockfile`.
3. Crear `.env` con variables de producción.
4. `pnpm build`.
5. `pnpm migrar` aplica migraciones pendientes sobre `DB_PATH`.
6. `pnpm importar:historicos` carga los Excel de la carpeta fuente.
7. Configurar servicio:
   - Windows: `pm2 start ecosystem.config.cjs --env production` con `pm2 save` y `pm2 startup`, o servicio NSSM apuntando a `node apps/api/dist/index.js` y `apps/web/dist` servido por el proxy.
   - Linux: unidad `systemd` con `Restart=always`, usuario dedicado y `EnvironmentFile`.
8. Configurar proxy reverso:
   - Servir `apps/web/dist` como archivos estáticos.
   - Redirigir `/api/*` a `http://127.0.0.1:3001`.
   - TLS obligatorio.
9. Verificar `GET https://<host>/api/health`.
10. Probar consulta en navegador y solicitar un OTP con una cédula autorizada de prueba.

### 10.4 Actualización

1. Backup previo con `pnpm respaldar:sqlite`.
2. Detener servicio.
3. Actualizar código.
4. `pnpm install --frozen-lockfile && pnpm build && pnpm migrar`.
5. Iniciar servicio y verificar salud y consulta.

## 11. Backups y restauración

### 11.1 Backup

Comando:

```
pnpm respaldar:sqlite
```

Comportamiento:

- Usa la API de backup de SQLite (`VACUUM INTO` o copia consistente con WAL).
- Guarda en `data/backups/estructura-financiera-YYYYMMDD-HHmmss.sqlite`.
- Copia los últimos N backups (por defecto 14) y elimina los más antiguos.
- Verifica integridad con `PRAGMA integrity_check`.
- No incluye `.env`.

Programar tarea diaria (Windows Task Scheduler o cron) en horario de baja actividad.

### 11.2 Restauración

1. Detener la API.
2. Copiar el backup elegido sobre `DB_PATH` (o cambiar `DB_PATH` al backup).
3. Verificar `PRAGMA integrity_check` y conteos de `cargas`.
4. Iniciar la API y verificar `/api/health` y el explorador.
5. Documentar fecha, motivo y backup usado.

Prueba de restauración obligatoria antes de salir a producción y una vez por trimestre.

## 12. Monitoreo y operación

- Health check externo cada 5 minutos a `/api/health`.
- Revisión semanal de logs de errores y de eventos `CARGA_RECHAZADA`.
- Alerta si el espacio en disco baja de 1 GB.
- Revisión mensual del tamaño de SQLite y de backups.
- Registro de cambios de allowlist y de contraseña SMTP en el control de cambios del equipo.

## 13. Runbook de incidentes

| Síntoma | Revisión | Acción |
|---|---|---|
| `/api/health` responde error | Logs de arranque, permisos de `DB_PATH`, migraciones pendientes. | Corregir variable o aplicar migración. Restaurar backup si la base está corrupta. |
| OTP no llega | `CORREO_MODO`, logs de nodemailer, conectividad SMTP, carpeta de spam. | Corregir configuración SMTP. Revisar si la cuenta está bloqueada. |
| Código siempre inválido | Hora del servidor, `OTP_VIGENCIA_MINUTOS`, último código solicitado. | Sincronizar reloj (NTP). Pedir código nuevo. |
| Carga rechazada por hoja inválida | Revisar nombre de hoja, fila de encabezado, columnas. | Corregir Excel y volver a cargar con el mismo OTP si no expiró. |
| Versión duplicada | Historial de la empresa y versión. | Confirmar reemplazo si corresponde o corregir la versión en el nombre del archivo. |
| Consulta lenta | `EXPLAIN QUERY PLAN`, tamaño de tablas, índices. | Aplicar migración de índice o revisar planes. |
| Disco lleno | Logs, backups, archivos en `data/archivos` y `data/tmp`. | Limpiar temporales y backups antiguos. Ampliar disco. |

## 14. Lista de verificación de salida a producción

- [ ] Variables de entorno de producción completas y validadas.
- [ ] SMTP real probado con una cédula autorizada real.
- [ ] Allowlist real cargada en código y revisada.
- [ ] Logos y nombres oficiales de las 5 empresas.
- [ ] 19 versiones cargadas y verificadas en el servidor.
- [ ] Backups programados y restauración probada.
- [ ] HTTPS activo y cookie `Secure`.
- [ ] Pruebas unitarias, integración y E2E en verde.
- [ ] Checklist de accesibilidad y visual completo.
- [ ] Manual de usuario entregado.
- [ ] Responsable técnico y contacto de soporte definidos.
