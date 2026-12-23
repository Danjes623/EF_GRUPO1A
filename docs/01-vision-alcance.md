# 01 - Visión y alcance

## 1. Contexto

El Grupo1A maneja la estructura financiera de sus empresas en archivos Excel versionados. La empresa activa es Viva1A. Los archivos actuales siguen el patrón de nombre `Estructura Finanicera V<versión>.xlsx`, por ejemplo `Estructura Finanicera V872026.xlsx`.

Hoy la consulta depende de abrir archivos Excel locales. Las versiones se acumulan, los nombres y el orden de las hojas cambian entre archivos y las personas sin acceso a la carpeta no pueden consultar la estructura.

La carpeta fuente es `Estructura_Financiera_ERP_Seven\ESTRUCTURA FINANCIERA\` y contiene 19 archivos con versiones `V632025` a `V872026`.

## 2. Problema

- Consultar la estructura financiera exige abrir varios Excel.
- Filtrar y buscar datos entre versiones es manual.
- No existe trazabilidad de quién cargó cada versión.
- Las personas sin permiso de carga no tienen una vista de consulta.
- Los archivos tienen celdas combinadas, secciones, notas y encabezados que no están en la primera fila.
- Algunas versiones incluyen hojas ocultas o auxiliares.

## 3. Objetivo general

Construir un aplicativo web que cargue los Excel de estructura financiera a SQLite y permita consultar, filtrar y buscar los datos por empresa, hoja y versión, con historial de cargas y autorización por correo para cargar archivos.

## 4. Objetivos específicos

1. Importar los 19 Excel históricos a SQLite sin perder datos ni contexto.
2. Clasificar las hojas de cada Excel por empresa y mostrarlas como categorías independientes.
3. Consultar cada hoja en la versión más reciente y filtrar por versión.
4. Permitir filtros combinados y búsqueda de texto sin distinguir tildes ni mayúsculas.
5. Autorizar cada carga con cédula + código OTP enviado al correo registrado.
6. Registrar cada carga en el historial con ID de carga, versión, fecha, empresa y usuario.
7. Permitir reemplazar una versión existente conservando el historial.
8. Mantener el espacio para las demás empresas del Grupo1A como "Próximamente".

## 5. Alcance de la versión 1

### Dentro

- Vista de inicio con título `Estructura Financiera Grupo1A`, logo de aplicación pendiente y botones flotantes de empresas.
- Selector de empresas. Viva1A activa. Cuatro empresas deshabilitadas con "Próximamente".
- Catálogo de hojas de Viva1A construido con las hojas visibles del Excel:
  - `Regionales`
  - `Proceso Especiales`
  - `Proyectos Marcha`
  - `Cuentas Médicas`
- Visor independiente por hoja.
- Versión más reciente por defecto al abrir una hoja.
- Selector de versión para consultar versiones anteriores.
- Filtros combinados por hoja:
  - Hoja Regionales: sucursal, proyecto, área de negocio, porcentaje.
  - Hoja Proceso Especiales: sucursal, proyecto, área de negocio, centro de costos.
  - Hoja Proyectos Marcha: sucursal, proyecto, área de negocio, porcentaje.
  - Hoja Cuentas Médicas: sucursal, proyecto, área de negocio, regional, zonal, asegurador.
- Búsqueda de texto libre en todas las columnas.
- Historial de cargas visible para cualquier usuario.
- Carga de Excel desde la web con autorización OTP.
- Previsualización antes de confirmar la carga.
- Reemplazo de una versión existente con confirmación explícita.
- Carga inicial de los 19 archivos históricos por script CLI.
- SQLite como única base de datos de la aplicación.

### Fuera de alcance

- Login de usuarios y sesiones de consulta.
- Edición de registros desde la interfaz.
- Eliminación de cargas desde la interfaz.
- Exportación a Excel o CSV.
- Aprobaciones por varios niveles.
- Notificaciones por correo distintas al OTP.
- Activación funcional de empresas distintas a Viva1A.
- Integración con ERP, SQL Server u otros sistemas.
- Firma de auditoría con cadena de hash.

## 6. Usuarios

| Usuario | Acceso | Necesidad |
|---|---|---|
| Consulta general | Sin login | Ver estructura financiera por empresa, hoja y versión. Filtrar y buscar. |
| Persona autorizada de carga | Cédula + OTP por carga | Cargar un Excel nuevo o reemplazar una versión. Ver historial. |
| Administrador técnico | Acceso al servidor | Configurar SMTP, autorizados, backups y carga inicial. |

La lista de personas autorizadas vive en el código de la API (`apps/api/src/auth/usuarios-autorizados.ts`) y se versiona con cambios controlados.

## 7. Flujo principal de consulta

1. La persona abre la aplicación.
2. Ve el título `Estructura Financiera Grupo1A` y los botones flotantes de empresas.
3. Selecciona `Viva1A`.
4. Ve las tarjetas de hojas de Viva1A con el conteo de registros de la versión más reciente.
5. Selecciona una hoja, por ejemplo `Proceso Especiales`.
6. Se abre la hoja con la versión más reciente.
7. Aplica filtros y búsqueda.
8. Puede cambiar la versión desde el selector y la hoja se mantiene.
9. Puede abrir el detalle de una fila para ver notas y observaciones.

## 8. Flujo principal de carga

1. En la vista de Viva1A, la persona pulsa `Cargar Excel`.
2. Ingresa su número de identificación.
3. El sistema verifica que la cédula exista en la lista de autorizados.
4. El sistema envía un código de 6 dígitos al correo registrado para esa cédula.
5. La persona ingresa el código.
6. El sistema habilita la carga por 10 minutos, para un solo archivo.
7. La persona selecciona el archivo `.xlsx`.
8. El sistema valida nombre, versión, hojas y estructura. Muestra previsualización con conteos y advertencias.
9. Si la versión ya existe para Viva1A, el sistema pide confirmar reemplazo.
10. La persona confirma.
11. El sistema guarda la carga, actualiza el catálogo de hojas, el historial y los datos visibles.
12. El sistema muestra el ID de carga, versión, fecha y total de registros.

## 9. Flujo de carga inicial

Un comando CLI importa los 19 Excel de `ESTRUCTURA FINANCIERA\` en orden de versión. Cada archivo genera una carga con origen `inicial` y usuario `Sistema (carga inicial)`. El comando es idempotente: si una versión vigente ya existe, la omite salvo que se indique `--reemplazar`.

## 10. Requisitos no funcionales

| Categoría | Requisito |
|---|---|
| Rendimiento | Respuesta de consulta menor a 200 ms con el dataset completo de las 19 versiones. |
| Disponibilidad | Aplicación en servidor interno. No requiere alta disponibilidad en v1. |
| Seguridad | OTP con hash, límite de intentos, rate limit y cookie `httpOnly`. |
| Integridad | Carga transaccional. Error en una hoja no guarda registros parciales. |
| Trazabilidad | Toda carga, reemplazo y evento OTP queda registrado. |
| Accesibilidad | Contraste AA, navegación por teclado, foco visible, etiquetas accesibles. |
| Responsive | Funciona en escritorio, tableta y móvil. |
| Compatibilidad | Navegadores modernos Chromium, Firefox y Edge. |
| Mantenibilidad | TypeScript estricto, lint, pruebas unitarias, integración y E2E. |

## 11. Criterios de éxito

- Los 19 archivos se cargan y sus conteos coinciden con la verificación independiente.
- Viva1A muestra 4 hojas y cada una abre en su versión más reciente.
- El selector de versión permite consultar cualquier versión vigente.
- Los filtros combinados y la búsqueda devuelven resultados correctos.
- Una persona no autorizada no puede cargar archivos.
- Una persona autorizada con OTP vigente carga un archivo y ve el resultado en historial.
- El reemplazo de versión deja la carga anterior marcada como `reemplazada`.
- La aplicación se despliega en servidor interno con SMTP real y backups.

## 12. Glosario

| Término | Significado |
|---|---|
| Empresa | Entidad del Grupo1A. Viva1A es la única activa. |
| Hoja / Tipo de hoja | Pestaña visible `EF - *` del Excel, clasificada en el catálogo de la empresa. |
| Versión | Código extraído del nombre del archivo, por ejemplo `V872026`. |
| Carga | Evento de importación de un Excel. Tiene `id_carga`. |
| Carga vigente | Carga cuyos datos se consultan. Hay una sola vigente por empresa y versión. |
| Carga reemplazada | Carga anterior reemplazada por una nueva carga de la misma versión. |
| OTP | Código de un solo uso enviado al correo autorizado. |
| Catálogo de hojas | Lista ordenada de hojas por empresa, construida con las cargas. |
| Sección | Agrupador interno de una hoja, por ejemplo `REGIONAL COSTA` o `PROCESO IMAGENOLOGIA`. |
| Registro | Fila de datos normalizada de una hoja. |
