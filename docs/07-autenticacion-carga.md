# 07 - Autenticación y carga

## 1. Alcance

- La consulta de la estructura financiera es pública, sin login.
- La carga de Excel requiere autorización por OTP enviado al correo registrado de una persona autorizada.
- No hay tabla de usuarios ni contraseñas.
- La lista de personas autorizadas vive en código y se versiona.
- Cada OTP autoriza una sola carga.
- Se permite reemplazar una versión existente con confirmación explícita.

## 2. Lista de personas autorizadas

Archivo: `apps/api/src/auth/usuarios-autorizados.ts`.

```ts
export interface UsuarioAutorizado {
  cedula: string;
  nombre: string;
  correo: string;
  activo: boolean;
  empresasPermitidas: string[]; // slugs, por ejemplo ['viva1a']
}

export const USUARIOS_AUTORIZADOS: readonly UsuarioAutorizado[] = [
  {
    cedula: "1000000001",
    nombre: "Persona de ejemplo",
    correo: "persona.ejemplo@grupo1a.local",
    activo: true,
    empresasPermitidas: ["viva1a"],
  },
];
```

Reglas:

- Cédula normalizada a solo dígitos.
- Búsqueda por cédula exacta y `activo = true`.
- La empresa debe estar en `empresasPermitidas` y activa en `empresas`.
- Si la persona no existe o está inactiva: `403 NO_AUTORIZADO` con mensaje `La cédula no está autorizada para cargar archivos.`
- Si la persona existe pero la empresa no está permitida: `403 NO_AUTORIZADO` con mensaje `La cédula no está autorizada para cargar archivos en esta empresa.`
- El correo de destino siempre sale de la allowlist, nunca de la solicitud.
- Los cambios a la lista requieren despliegue o reinicio de la API.

## 3. Flujo OTP y autorización de carga

```
Persona              Web                     API                        Correo / SQLite
   |                  |                       |                            |
   |-- cédula ------->|                       |                            |
   |                  |-- POST otp/solicitar ->|                            |
   |                  |                       |-- valida allowlist ------->|
   |                  |                       |-- invalida códigos previos |
   |                  |                       |-- guarda hash OTP -------->| otp_codigos
   |                  |                       |-- envía correo ----------->| SMTP / log
   |<-- "código enviado" ---------------------|                            |
   |-- código ------->|                       |                            |
   |                  |-- POST otp/verificar ->|                            |
   |                  |                       |-- valida hash, vigencia, intentos
   |                  |                       |-- marca usado, guarda token hash
   |                  |<-- Set-Cookie autorizacion_carga ------------------
   |                  |                       |                            |
   |-- archivo ------>|                       |                            |
   |                  |-- POST previsualizar ->| parsea, valida, guarda temporal
   |<-- previsualización ---------------------|                            |
   |-- confirmar ---->|                       |                            |
   |                  |-- POST confirmar ----->| transacción de carga / reemplazo
   |                  |                       |-- marca autorización usada
   |<-- carga completada (id_carga) ----------|                            |
```

### 3.1 Solicitud de código

- Entrada: `cedula`, `empresaSlug`.
- Normalizar cédula.
- Validar allowlist, empresa activa y permitida.
- Límite de reenvío: si existe código vigente creado hace menos de `OTP_REENVIO_SEGUNDOS` (60 s), `429 REENVIO_EN_ESPERA`.
- Límite por hora: máximo `OTP_MAX_SOLICITUDES_HORA` (5) solicitudes por cédula en 60 minutos. `429 DEMASIADAS_SOLICITUDES`.
- Invalidar códigos vigentes anteriores de la cédula (`invalidado_en = ahora`).
- Generar código de 6 dígitos con `crypto.randomInt(0, 1000000)` y ceros a la izquierda.
- Guardar `codigo_hash = SHA-256(OTP_SAL + ":" + cedula + ":" + codigo)`.
- `expira_en = ahora + OTP_VIGENCIA_MINUTOS` (10 min).
- Enviar correo.
- Responder con `correoEnmascarado` y tiempos.
- Registrar evento `OTP_SOLICITADO`.

### 3.2 Verificación de código

- Entrada: `cedula`, `codigo`, `empresaSlug`.
- Buscar el código más reciente de la cédula que no esté usado, no invalidado y no expirado.
- Si no hay código vigente:
  - Si el último código expiró sin usar: `410 CODIGO_EXPIRADO`.
  - Si fue invalidado por una solicitud nueva: `410 CODIGO_EXPIRADO` con mensaje `El código fue reemplazado por uno nuevo.`.
  - Si fue bloqueado por intentos: `429 CODIGO_BLOQUEADO`.
- Comparar hash en tiempo constante (`crypto.timingSafeEqual` sobre buffers de igual longitud).
- Código incorrecto: incrementar `intentos`. Si `intentos >= OTP_MAX_INTENTOS` (5): invalidar código y responder `429 CODIGO_BLOQUEADO`. Si no: `400 CODIGO_INVALIDO` con `intentosRestantes`.
- Código correcto:
  - Marcar `usado_en`.
  - Generar token aleatorio de 32 bytes en base64url.
  - Guardar `SHA-256(token)` en `autorizaciones_carga` con cédula, empresa, vigencia `AUTORIZACION_CARGA_MINUTOS` (10 min).
  - Enviar cookie `autorizacion_carga` con `HttpOnly`, `SameSite=Strict`, `Path=/api/cargas`, `Secure` en producción y `Max-Age=600`.
  - Registrar `OTP_VERIFICADO`.
- Un código solo se puede verificar una vez. La autorización se consume al confirmar una carga.

### 3.3 Uso de la autorización

- La cookie solo se envía a `/api/cargas/*`.
- Cada solicitud con cookie valida: hash existe, `usada_en IS NULL`, `expira_en > ahora`, empresa coincide.
- La autorización permite previsualizar varios archivos hasta confirmar uno o expirar.
- Al confirmar una carga: `usada_en = ahora`. La cookie queda inservible para cargas.
- Para otra carga se solicita un nuevo OTP.
- La autorización no permite consultar endpoints públicos ni modificar datos fuera de la carga.

## 4. Medidas de seguridad

| Amenaza | Control |
|---|---|
| Fuerza bruta de código | 5 intentos máximos, bloqueo, expiración 10 min, rate limit. |
| Enumeración de cédulas por correo | El correo destino no se elige por el usuario y se enmascara en respuesta. |
| Reenvío masivo de correos | 60 s entre reenvíos y 5 solicitudes por hora por cédula. |
| Robo de código | Solo hash en SQLite. Nunca en logs. Un solo uso. |
| Robo de cookie | `HttpOnly`, `SameSite=Strict`, `Secure` en HTTPS, vigencia 10 min. |
| CSRF en carga | `SameSite=Strict` + validación de `Origin` contra `WEB_ORIGIN`. |
| Archivo malicioso | Solo `.xlsx`, límite 10 MB, validación ZIP, parser sin macros. |
| Zip bomb | Límite de tamaño descomprimido y de celdas por libro (configurable). |
| Inyección SQL | Sentencias preparadas con parámetros. |
| XSS en nombres de archivo o celdas | React escapa por defecto. Nunca `dangerouslySetInnerHTML`. |
| Path traversal | Nombre de archivo saneado. Archivo guardado por hash. |
| Fuga de secretos | `.env` fuera del repositorio. Logs sin OTP ni SMTP. |
| Suplantación | La cédula debe estar en allowlist y el código llega al correo registrado. |
| Repudio de carga | Historial con usuario, fecha, ID carga, hash y eventos de auditoría. |

## 5. Correo

Interfaz `ServicioCorreo`:

```ts
interface ServicioCorreo {
  enviarOtp(destino: string, nombre: string, codigo: string, vigenciaMinutos: number): Promise<void>;
}
```

Implementaciones:

- `CorreoLog` (`CORREO_MODO=log`): escribe en log `[correo:log] OTP para <correo enmascarado> generado` sin imprimir el código. En entorno de desarrollo expone el código solo en la respuesta de la UI cuando `NODE_ENV=development` y `CORREO_MODO=log`, para pruebas locales.
- `CorreoSmtp` (`CORREO_MODO=smtp`): `nodemailer.createTransport` con host, puerto, secure, auth y `from`.

Plantilla HTML:

- Asunto: `Código de autorización - Estructura Financiera Grupo1A`.
- Encabezado sobrio con título `Estructura Financiera Grupo1A`.
- Texto: `Hola, <nombre>. Usa este código para autorizar la carga de un archivo Excel:`
- Código grande en monoespaciada con espaciado entre dígitos.
- Texto: `El código vence en 10 minutos y solo se puede usar una vez.`
- Advertencia: `Si no solicitaste este código, ignora este mensaje. No compartas el código con nadie.`
- Sin imágenes remotas ni scripts.
- Versión texto plano incluida.

Configuración SMTP en producción:

```
CORREO_MODO=smtp
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=cuenta@grupo1a.com
SMTP_PASS=secreto
SMTP_FROM=Estructura Financiera <cuenta@grupo1a.com>
```

La API valida las variables al arrancar. Si `NODE_ENV=production` y falta alguna, no arranca.

## 6. Reemplazo de versión

Cuándo aplica: existe una carga `vigente` para la misma empresa y versión.

UI:

1. La previsualización devuelve `requiereReemplazo: true` y datos de la carga vigente.
2. Paso 3 muestra alerta de advertencia con el ID de la carga que será reemplazada.
3. Paso 4 exige pulsar `Confirmar y reemplazar versión`.
4. `AlertDialog` con texto:
   - Título: `¿Reemplazar la versión V872026?`
   - Descripción: `La carga C-000019 quedará en el historial como reemplazada. Los datos visibles serán los del nuevo archivo.`
   - Botones: `Cancelar` y `Reemplazar versión`.

API:

- `POST /api/cargas/confirmar` con `reemplazar: true`.
- Si no se envía `reemplazar: true`: `409 VERSION_EXISTENTE` con `detalles: { idCargaVigente, fechaCarga, requiereConfirmacion: true }`.
- Si el archivo es idéntico al vigente (mismo hash): `409 ARCHIVO_DUPLICADO`. No tiene sentido reemplazar por el mismo archivo.

Datos:

- Nueva carga en estado `vigente`, `reemplaza_a = id_carga anterior`.
- Carga anterior: `estado = 'reemplazada'`, `reemplazada_por = nueva`, `reemplazada_en = ahora`.
- Registros y notas de la carga anterior se conservan.
- El catálogo de hojas no cambia de orden.
- El historial muestra ambas cargas relacionadas.

## 7. Auditoría

Eventos registrados en `eventos_auditoria`:

| Evento | Cuándo | Datos |
|---|---|---|
| `OTP_SOLICITADO` | Solicitud válida de código. | Cédula, empresa, correo enmascarado. |
| `OTP_RECHAZADO` | Cédula no autorizada o límite. | Cédula, motivo. |
| `OTP_FALLIDO` | Código incorrecto. | Cédula, intentos restantes. |
| `OTP_VERIFICADO` | Código correcto. | Cédula, empresa. |
| `CARGA_PREVISUALIZADA` | Archivo válido previsualizado. | Cédula, versión, hash, totales. |
| `CARGA_RECHAZADA` | Archivo inválido o error de estructura. | Cédula, motivo, nombre de archivo. |
| `CARGA_CONFIRMADA` | Carga nueva guardada. | Cédula, id_carga, versión, totales. |
| `REEMPLAZO_CONFIRMADO` | Reemplazo guardado. | Cédula, id_carga nuevo, id_carga reemplazada, versión. |

Nunca se guarda el código OTP en claro ni el token de cookie.

## 8. Endurecimiento HTTP

- `helmet` con CSP.
- CORS con `origin: WEB_ORIGIN` y `credentials: true`.
- Validación de `Origin` en `POST /api/cargas/*`.
- Rate limit global 300 solicitudes por minuto por IP; OTP 10 por minuto por IP; confirmar 10 por minuto por IP.
- Límite de cuerpo multipart: 1 archivo, 10 MB.
- Timeouts de solicitud razonables.
- Respuestas de error sin trazas en producción.
- Logs con `requestId`, ruta, código de estado y duración. Sin cuerpos.

## 9. Pruebas de seguridad mínimas

1. Cédula fuera de allowlist: 403 `NO_AUTORIZADO` y no se envía correo.
2. Código incorrecto 5 veces: bloqueo `CODIGO_BLOQUEADO`.
3. Código expirado: `CODIGO_EXPIRADO`.
4. Reutilizar código ya verificado: rechazo.
5. Confirmar carga y reutilizar cookie: `AUTORIZACION_REQUERIDA`.
6. Confirmar sin cookie: 401.
7. Confirmar validación de otra cédula: 403.
8. Subir `.xls` renombrado a `.xlsx`: `ARCHIVO_INVALIDO`.
9. Nombre sin versión: `VERSION_NO_DETECTADA`.
10. Reenvío antes de 60 s: `REENVIO_EN_ESPERA`.
11. Sexta solicitud en una hora: `DEMASIADAS_SOLICITUDES`.
12. Archivo mayor a 10 MB: `ARCHIVO_MUY_GRANDE`.
13. Logs no contienen el código OTP ni la contraseña SMTP.
