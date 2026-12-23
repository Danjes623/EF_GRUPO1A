# 06 - UI/UX

> Sistema visual: [diseno/estructura_financiera_grupo1a_sistema_editorial_contable.md](diseno/estructura_financiera_grupo1a_sistema_editorial_contable.md). Especímenes previos: [diseno/fase4-deck.html](diseno/fase4-deck.html).

## 1. Dirección visual

Concepto: **Libro Contable Editorial — Grupo1A**. La estructura financiera se presenta como un libro mayor impreso: superficies de papel tonal, filetes de 1 px, jerarquía Newsreader + IBM Plex Sans y cifras tabulares en IBM Plex Mono. No usa plantillas SaaS, gradientes decorativos, glassmorphism ni sombras innecesarias.

- **Inicio**: título `Estructura Financiera Grupo1A` con marca `MarcaGrupo1a` usando el emblema PNG oficial sin wordmark `public/logos/EF-Grupo1A.png` (`375×360`, recortado al contenido y con fondo transparente; altura `64 px` móvil y `80 px` escritorio). Debajo, grilla completa de botones flotantes para las cinco empresas. Viva1A usa su logo oficial y abre un popover animado anclado al botón; las demás están deshabilitadas con `Próximamente`.
- **Favicon**: `public/logos/favicon.png` (`192×192`, emblema sin texto centrado sobre fondo transparente).
- **Empresa**: las hojas se presentan como fichas de índice de un libro: etiqueta, conteo, versión más reciente y una línea de porcentaje de participación. No son pestañas genéricas.
- **Hoja**: el visor es una tabla contable con encabezado fijo, códigos en monoespaciada y porcentaje representado con una barra fina ámbar más el valor exacto.
- El resto de la interfaz es silencioso: sin sombras fuertes, sin gradientes decorativos, sin emojis.

## 2. Tokens de diseño

### 2.1 Color

| Token | Valor | Uso |
|---|---|---|
| `--background` | `#F6F9FF` | Fondo general, papel frío archivístico. |
| `--foreground` | `#181C20` | Texto principal. |
| `--card` | `#FFFFFF` | Superficie de tarjetas y tabla. |
| `--card-foreground` | `#181C20` | Texto sobre tarjeta. |
| `--primary` | `#00628F` | Acciones principales, encabezados y bordes activos. |
| `--primary-foreground` | `#FFFFFF` | Texto sobre primario. |
| `--primary-hover` | `#004F73` | Hover de primario. |
| `--accent` | `#2896D3` | Barras de porcentaje y marcadores de índice. |
| `--accent-foreground` | `#272727` | Texto sobre acento. |
| `--accent-container` | `#E6F2FF` | Fondo de chips y selección cerúlea. |
| `--on-accent-container` | `#00344E` | Texto sobre contenedor cerúleo. |
| `--secondary` | `#E2F5C4` | Contenedor verde hoja para selección y estados. |
| `--secondary-foreground` | `#1F3700` | Texto sobre verde hoja. |
| `--muted` | `#F1F4F9` | Fondos apagados y filas de sección. |
| `--muted-foreground` | `#3F4850` | Texto secundario. |
| `--border` | `#BFC7D1` | Bordes y divisores. |
| `--input` | `#6F7881` | Borde de campos. |
| `--ring` | `#00628F` | Anillo de foco. |
| `--destructive` | `#BA1A1A` | Errores y acciones destructivas. |
| `--error-container` | `#FFDAD6` | Fondo de alertas de error. |
| `--on-error-container` | `#93000A` | Texto sobre error. |
| `--success` | `#416900` | Estado `Actual` y confirmaciones. |
| `--success-foreground` | `#FFFFFF` | Texto sobre verde editorial. |
| `--warning` | `#805200` | Advertencias y reemplazos. |
| `--warning-container` | `#FFECD1` | Fondo de advertencias. |
| `--on-warning-container` | `#462B00` | Texto sobre advertencia. |

Contraste mínimo AA (4.5:1) en texto. Los códigos, versiones, IDs, porcentajes y fechas usan `IBM Plex Mono` con `tabular-nums`.

### 2.2 Tipografía

| Rol | Familia | Uso |
|---|---|---|
| Display / títulos | `Newsreader` (400, 500, 600) | Título de vista, nombre de empresa, encabezados de hoja. |
| Cuerpo / interfaz | `IBM Plex Sans` (400, 500, 600) | Texto, botones, etiquetas, filtros. |
| Monoespaciada | `IBM Plex Mono` (400, 500) | Códigos, versiones, IDs de carga, porcentajes y fechas. |
| Iconos | `Material Symbols Outlined Variable` | Iconografía única mediante el componente `Icono`. |

Escala:

| Token | Tamaño / interlineado | Uso |
|---|---|---|
| `text-xs` | 12 / 16 | Etiquetas de apoyo, metadatos. |
| `text-sm` | 13 / 18 | Cuerpo de tabla, filtros. |
| `text-base` | 14 / 20 | Cuerpo principal. |
| `text-lg` | 18 / 24 | Subtítulos. |
| `text-2xl` | 22 / 28 | Encabezados de sección. |
| `text-4xl` | 36 / 42 | Título de inicio en escritorio. |

Reglas: sin mayúsculas decorativas en etiquetas. Sin numeración decorativa de secciones. Sin acentuar una sola palabra del titular con otro color.

### 2.3 Espaciado, radios y bordes

- Escala de espaciado: 4, 8, 12, 16, 24, 32 px.
- Contenedor máximo: 1360 px con padding lateral de 16 px móvil y 32 px escritorio.
- Radios: `--radius-sm: 4px`, `--radius-md: 6px` (botones, tarjetas y campos), `--radius-lg: 12px` (paneles); `rounded-full` solo para botones pill de empresa y badges/chips.
- Bordes: 1 px `--border`. Sin sombras en tarjetas ni paneles; los overlays usan scrim oscuro al 35 % y borde nítido.

### 2.4 Movimiento

- Una sola entrada orquestada en inicio: logo de aplicación, título y botones de empresas aparecen con desplazamiento vertical leve de 8 px y opacidad, 200 ms.
- Transiciones de hover y foco: 120 ms con `--ease-out`.
- Apertura de superficies: 200 ms con `cubic-bezier(0.2, 0, 0, 1)`.
- Salida de superficies: 150 ms con `cubic-bezier(0.3, 0, 1, 1)`.
- Todo respeta `prefers-reduced-motion: reduce`.

## 3. Arquitectura de información

```
Inicio (/)
 ├─ Logo de aplicación (placeholder G1) y título "Estructura Financiera Grupo1A"
 └─ Empresas como botones flotantes
     └─ Viva1A (/empresa/viva1a)
         ├─ Resumen de versión actual
         ├─ Tarjetas de hojas (selector de catálogo)
         └─ Hoja seleccionada (?hoja=regionales&version=V872026)
             ├─ Selector de versión
             ├─ Filtros y búsqueda
             ├─ Tabla paginada
             └─ Panel de detalle de fila
         ├─ Historial (panel o drawer en la misma vista)
         └─ Cargar Excel (diálogo modal)
```

Rutas web:

| Ruta | Vista |
|---|---|
| `/` | Inicio con título, logo de aplicación y botones flotantes de empresas. |
| `/empresa/:slugEmpresa` | Empresa con selector de hojas, visor de hoja seleccionada, historial en panel y botón de carga. |

- La hoja seleccionada se guarda en el query `hoja` de `/empresa/:slugEmpresa`. Sin `hoja`, la vista muestra solo el resumen y el selector de hojas.
- La URL conserva hoja, versión y filtros seleccionados (`hoja`, `version`, `q`, `sucursal`, `proyecto`, `area`, `centro`, `regional`, `zonal`, `asegurador`, `seccion`, `page`).
- Recargar la página restaura el mismo estado.
- El historial no tiene ruta propia. Se abre en panel lateral en escritorio o `Drawer` en móvil.

## 4. Wireframes

### 4.1 Inicio (escritorio)

```
+----------------------------------------------------------------------+
|  [G1]  Estructura Financiera Grupo1A                                 |
|        Consulta las hojas de estructura financiera por empresa...   |
+----------------------------------------------------------------------+
|  Empresas                                                            |
|  [ logo Viva1A IPS ] [ Empresa 2 ] [ Empresa 3 ] [ Empresa 4 ] [ 5 ] |
|                                                                      |
|  Al seleccionar Viva1A, popover anclado al botón:                    |
|  +------------------------------------------+                        |
|  | Versión actual                   [Cerrar] |                        |
|  | V872026                                  |                        |
|  | ---------------------------------------- |                        |
|  |    4             669            19       |                        |
|  |  Hojas        Registros      Versiones   |                        |
|  | ---------------------------------------- |                        |
|  | Última carga: 22 dic 2026                |                        |
|  |                          [Explorar estructura] |                   |
|  +------------------------------------------+                        |
+----------------------------------------------------------------------+
```

### 4.2 Empresa Viva1A

```
+----------------------------------------------------------------------+
| Inicio / Viva1A                                     [Cargar Excel]   |
+----------------------------------------------------------------------+
| Versión actual V872026 · 4 hojas · 669 registros                    |
| Última carga C-000019 · 22 dic 2026 10:20 · Sistema (carga inicial)   |
+----------------------------------------------------------------------+
| Hojas de la estructura                                               |
| +------------------+ +------------------+ +------------------+       |
| | 01 Regionales    | | 02 Proceso       | | 03 Proyectos     |       |
| | 139 registros    | |    Especiales    | |    Marcha        |       |
| | V872026          | | 138 registros    | | 3 registros      |       |
| | [Ver hoja ->]    | | [Ver hoja ->]    | | [Ver hoja ->]    |       |
| +------------------+ +------------------+ +------------------+       |
| +------------------+                                                |
| | 04 Cuentas       |   Historial reciente                           |
| |    Médicas       |   C-000019 V872026 22/12/2026 Sistema         |
| | 389 registros    |   C-000018 V862026 22/12/2026 Sistema  ...    |
| +------------------+                                                |
+----------------------------------------------------------------------+
```

La numeración `01..04` es índice real del catálogo de hojas, no decoración. Al seleccionar una tarjeta se actualiza el query `hoja` y se muestra el visor 4.3 dentro de la misma vista.

### 4.3 Visor de hoja (dentro de `/empresa/:slugEmpresa?hoja=...`)

```
+----------------------------------------------------------------------+
| Inicio / Viva1A / Proceso Especiales          [Cargar Excel]         |
+----------------------------------------------------------------------+
| Proceso Especiales           Versión: [V872026 v]  138 registros     |
| [Buscar en esta hoja...                                    ]         |
| Sucursal [Todas v] Proyecto [Todos v] Área [Todas v] Centro [Todos v]|
| Sección [Todas v]                         [Limpiar filtros]          |
| Chips: Regional COSTA x   Pgp-Subsidiado x                          |
+----------------------------------------------------------------------+
| Cód. sucursal | Sucursal | Cód. proyecto | Proyecto | ... | %        |
| 11010202      | SL - ... | 1106003        | Contrato | ... | [bar] 1  |
| ...                                                                  |
|                                                      1-50 de 138     |
+----------------------------------------------------------------------+
```

Columnas visibles por hoja:

| Hoja | Columnas |
|---|---|
| Regionales | Código sucursal, Sucursal, Código proyecto, Proyecto, Código área, Área de negocio, % estructura |
| Proceso Especiales | Código sucursal, Sucursal, Código proyecto, Proyecto, Código área, Área de negocio, Código centro costos, Nombre centro costos |
| Proyectos Marcha | Igual que Regionales |
| Cuentas Médicas | Código sucursal, Sucursal, Código proyecto, Proyecto, Código área, Área de negocio, Regional, Zonal, Asegurador, Observaciones |

La columna `Sección` se muestra como agrupador visual al cambiar de sección o en el panel de detalle, para no repetir texto en cada fila. Si la persona filtra por sección, se muestra como columna.

### 4.4 Historial (panel dentro de la vista de empresa, sin ruta propia)

```
+----------------------------------------------------------------------+
| Historial de cargas - Viva1A                          [Filtro estado] |
+----------------------------------------------------------------------+
| ID carga | Versión | Fecha (Bogotá) | Empresa | Usuario | Estado      |
| C-000020 | V872026 | 22/12/2026 15:00| Viva1A | Ana P.  | Actual      |
| C-000019 | V872026 | 22/12/2026 10:20| Viva1A | Sistema | Reemplazada |
+----------------------------------------------------------------------+
```

### 4.5 Diálogo de carga

```
Paso 1 Autorización        Paso 2 Código             Paso 3 Archivo           Paso 4 Confirmar
+---------------------+    +---------------------+    +---------------------+    +---------------------+
| Cédula              |    | Código de 6 dígitos |    | [Seleccionar .xlsx] |    | V872026 · 669 reg.  |
| [__________]        | -> | [_][_][_][_][_][_]  | -> | Hoja1: omitida      | -> | 4 hojas             |
| [Enviar código]     |    | [Verificar]         |    | Reg.: 139 · 138 ... |    | [!] Reemplaza C-019 |
|                     |    | Reenviar en 00:42   |    | [Continuar]         |    | [Confirmar carga]   |
+---------------------+    +---------------------+    +---------------------+    +---------------------+
```

## 5. Pantallas y comportamiento

### 5.1 Inicio

- Título exacto `Estructura Financiera Grupo1A` con marca `MarcaGrupo1a` usando el emblema PNG oficial sin wordmark en `public/logos/EF-Grupo1A.png`. Viva1A muestra su logo oficial `LogoViva1aIPS.png` centrado sobre fondo blanco y ajustado al botón; las otras cuatro usan icono institucional.
- Las cinco empresas ocupan una grilla responsive: una columna móvil, tres en tableta y cinco en escritorio.
- Viva1A activa muestra su logo oficial centrado sobre fondo blanco, ajustado al botón (`44 px` móvil, `48 px` escritorio), sin texto de estado ni acción. Al abrir el `Popover` el botón pasa a estado seleccionado con escala `1.02`, borde primario y halo `--accent-container` mediante transición de `200 ms` `ease-out`; al cerrar vuelve a su estado base. El popover se ancla al botón, con origen de transformación en el botón, entrada de 200 ms y salida de 150 ms. El resumen se despliega dentro del popover, no inline, con botón `Cerrar resumen`.
- Estado sin datos: Viva1A muestra `Aún no hay cargas` y botón `Cargar Excel`.
- El popover de Viva1A no repite logo ni título: muestra `Versión actual` con la versión en mono, tres métricas compactas (`Hojas`, `Registros`, `Versiones`), `Última carga` y acción `Explorar estructura`, con botón `Cerrar resumen`. El nombre accesible del popover es `Resumen de Viva1A`.
- Los botones de empresa usan `aria-expanded` y `aria-controls`; el popover cierra con clic fuera, Escape o `Cerrar resumen`, y devuelve el foco al botón. Las empresas próximas están deshabilitadas y sin acción.

### 5.2 Empresa

- Encabezado responsive: en móvil las migas de pan ocupan la primera fila y las acciones la segunda. Incluye nombre, botón `Historial` y botón `Cargar Excel` deshabilitado con etiqueta `Próximamente`. Para Viva1A el `h1` usa su logo oficial sin fondo (`LogoViva1aIPS.png`, altura `36 px` móvil y `44 px` escritorio) con nombre accesible `Viva1A`; las demás empresas muestran su nombre como texto.
- Resumen de versión actual: versión, fecha de última carga, total de registros y número de hojas en la versión actual.
- Selector de hojas: tarjetas del catálogo con etiqueta, cantidad de registros de la versión más reciente, última versión y acción visible `Ver hoja` o `Ver tabla`. La tarjeta activa muestra `Hoja abierta`. Seleccionar una actualiza el query `hoja` y muestra o actualiza el visor en la misma vista.
- Hoja sin datos en la versión actual: tarjeta con estado `Sin datos en Vxxxx` y enlace para abrir en la última versión que la contiene.
- Historial reciente: últimas 5 cargas con botón `Ver todo` que abre el panel de historial en la misma vista.
- Botón `Cargar Excel` visible y deshabilitado hasta la Fase 5. No simula una acción que aún no existe.

### 5.3 Visor de hoja

- Se muestra dentro de `/empresa/:slugEmpresa` cuando existe el query `hoja`.
- Título de hoja como encabezado principal y botón `Volver a hojas` que limpia el query `hoja` sin perder la versión seleccionada.
- Selector de versión: muestra versiones disponibles que contienen la hoja, con la más reciente preseleccionada. Etiqueta `Versión`.
- Al cambiar de hoja: se actualiza el query `hoja` y se conserva la versión si esta contiene la nueva hoja.
- Al cambiar versión: se conservan hoja y filtros compatibles; los filtros sin valores en la nueva versión se limpian y se muestra el aviso `Se limpiaron filtros que no existen en Vxxxx`.
- Mientras se actualizan resultados se muestra `Actualizando…` y la tabla reduce su opacidad; `aria-busy` y `aria-live` siguen activos.
- Búsqueda con debounce de 250 ms y botón `Limpiar búsqueda` dentro del campo.
- Filtros por campo según hoja y valores disponibles (`facetas`). Los filtros de sucursal, proyecto, área y centro son listas con búsqueda interna y código + nombre.
- Chips de filtros activos con botón de quitar. Botón `Limpiar filtros`.
- Tabla: encabezado fijo al hacer scroll, filas de 44 px, códigos en `IBM Plex Mono`, porcentaje con barra fina cerúlea y valor exacto (`45 %`).
- Clic o Enter en fila abre panel lateral de detalle con todos los campos, `seccion`, `fila_excel`, carga y hoja.
- Paginación inferior con página actual, total de páginas y selector de tamaño (25, 50, 100).
- Estados:
  - Cargando: esqueleto de tabla.
  - Error: alerta con botón `Reintentar`.
  - Hoja inexistente en la versión: estado vacío `Esta versión no incluye la hoja Proceso Especiales` y botón `Ver versión Vxxxx`.
  - Filtros sin resultados: estado vacío `No hay registros con estos filtros` y botón `Limpiar filtros`.
- En móvil: filtros se abren en panel inferior (`Sheet`); tabla con scroll horizontal y primera columna fija; detalle en panel inferior.

### 5.4 Historial

- Se muestra en panel lateral (`Sheet`) en escritorio o `Drawer` en móvil, dentro de `/empresa/:slugEmpresa`. No tiene ruta propia.
- Tabla con columnas: ID carga, versión, fecha (Bogotá), empresa, usuario, estado, registros.
- Filtro por estado: `Todas`, `Actuales`, `Reemplazadas`.
- Estado de carga como `Badge`: `Actual` en primario, `Reemplazada` en secundario.
- La carga reemplazada muestra debajo del ID `Reemplazada por C-000020`. La carga nueva muestra `Reemplaza a C-000019`.
- Usuario visible: nombre. Cédula y correo enmascarados en tooltip o detalle.
- En móvil: tarjetas por carga.

### 5.5 Diálogo de carga

Paso 1. Autorización:
- Campo `Cédula` con etiqueta visible y texto de ayuda `Ingresa tu número de identificación sin puntos.`
- Botón `Enviar código`.
- Error visible bajo el campo para cédula no autorizada o formato inválido.

Paso 2. Código:
- Campo `Código de verificación` con 6 recuadros (`InputOTP`), etiqueta visible.
- Texto: `Enviamos un código de 6 dígitos al correo registrado. Vence en 10 minutos.`
- Contador para `Reenviar código` (60 s).
- Error: código incorrecto, expirado o bloqueado.

Paso 3. Archivo:
- Zona de carga con botón `Seleccionar archivo` y texto `Archivo Excel .xlsx, máximo 10 MB`.
- Muestra resultado de la previsualización: versión detectada, totales por hoja, hojas omitidas con motivo, advertencias.
- Si la versión existe, aviso destacado: `La versión V872026 ya existe. Si continúas, la carga C-000019 quedará marcada como reemplazada en el historial.`
- Botones `Cancelar` y `Continuar`.

Paso 4. Confirmar:
- Resumen: versión, empresa, total de registros, hojas importadas, hojas omitidas.
- Si aplica reemplazo, botón `Confirmar y reemplazar versión` con `AlertDialog` de confirmación explícita.
- Si no aplica, botón `Confirmar carga`.

Éxito:
- Panel con `Carga completada`, ID de carga en monoespaciada, versión, fecha Bogotá y total de registros.
- Botones `Ver datos` (abre la primera hoja de la carga en la nueva versión) y `Cerrar`.
- El catálogo, resumen e historial se invalidan en TanStack Query y se refrescan.

Cierre:
- Al cerrar en cualquier paso se descarta la previsualización con `POST /api/cargas/cancelar` si existe.

## 6. Componentes shadcn/ui y reglas de composición

| Necesidad | Componente |
|---|---|
| Botones | `Button` con variantes estándar. Icono con `data-icon`. |
| Campos de texto | `Field`, `FieldLabel`, `FieldDescription`, `FieldMessage` + `Input`. |
| Código OTP | `InputOTP`, `InputOTPGroup`, `InputOTPSlot`. |
| Selectores de filtro | `Popover` + `Command` o `Select` con búsqueda. |
| Chips de filtros activos | `Badge` con botón de quitar accesible. |
| Tabla | `Table` envuelta en contenedor con scroll y encabezado fijo. |
| Paginación | `Pagination` o botones de página. |
| Detalle de fila | `Sheet` lateral en escritorio, `Drawer` inferior en móvil. |
| Diálogo de carga | `Dialog` con `DialogTitle` visible y `DialogDescription`. |
| Confirmar reemplazo | `AlertDialog` con descripción de consecuencia. |
| Estado vacío | `Empty` con título, descripción y acción. |
| Alertas y advertencias | `Alert`. |
| Carga | `Skeleton` con forma de tabla. |
| Notificaciones | `sonner` (`toast`). |
| Migas de pan | `Breadcrumb`. |
| Historial de versión actual | `Badge`. |
| Pestañas | No se usan para hojas. Las hojas son tarjetas de catálogo. |

Reglas:

- Usar colores semánticos (`bg-background`, `text-muted-foreground`, `bg-primary`). No colores crudos de Tailwind.
- Layout con `flex` y `gap-*`. No `space-x-*` ni `space-y-*`.
- `size-*` para dimensiones iguales.
- Diálogos y sheets siempre con título; si es visualmente oculto, `sr-only`.
- Iconos de Material Symbols Outlined mediante el componente `Icono`, sin tamaños manuales dentro de botones.
- Formularios con `FieldGroup` y `Field`.
- Validación con `data-invalid` en `Field` y `aria-invalid` en el control.

## 7. Contenido y microcopy

- Idioma: español, oración capitalizada, verbos activos.
- Nombres de acción estables:
  - Botón `Enviar código` produce texto `Código enviado al correo registrado.`
  - Botón `Confirmar carga` produce `Carga completada`.
  - Botón `Confirmar y reemplazar versión` produce `Carga completada. La versión anterior quedó en el historial.`
- Errores explican qué pasó y cómo seguir: `El archivo no contiene una versión con formato V###### en el nombre. Renómbralo como Estructura Financiera V872026.xlsx.`
- No hay mensajes que culpen a la persona ni disculpas vacías.
- Estados vacíos invitan a actuar: `Aún no hay cargas para Viva1A.` + `Cargar Excel`.

## 8. Accesibilidad

- Contraste AA en todos los textos y controles.
- Foco visible con anillo `--ring` de 2 px y desplazamiento de 2 px.
- Navegación completa por teclado: el logo placeholder no recibe foco; los botones de empresa activos son botones o enlaces; filas de tabla son enfocables con Enter para abrir detalle.
- Tabla semántica con `<thead>`, `<tbody>`, `<th scope="col">` y `aria-sort` cuando aplique.
- Selector de versión y filtros con etiquetas asociadas.
- El diálogo atrapa el foco, cierra con Escape salvo durante una operación en curso y devuelve el foco al botón que lo abrió.
- Anuncios de cambio de resultados con región `aria-live="polite"`: `138 registros encontrados`.
- El código OTP nunca se registra en consola ni en logs.
- Movimiento reducido respetado.
- Área táctil mínima de 44 x 44 px en móvil.

## 9. Responsive

| Rango | Comportamiento |
|---|---|
| `< 640px` | Una columna. Botones de empresa apilados. Tarjetas de hojas apiladas. Filtros en Drawer. Tabla con scroll horizontal y primera columna fija. |
| `640px - 1023px` | Tres columnas para empresas y dos para hojas. Filtros en dos filas. |
| `>= 1024px` | Layout de escritorio. Cuatro tarjetas de hojas en grilla de 2 x 2 o 4 columnas según ancho. Panel de detalle lateral. |

Sin scroll horizontal de página en ningún ancho. Los contenedores de tabla manejan su propio scroll.

## 10. Checklist visual previo a entrega

- [x] Título exacto `Estructura Financiera Grupo1A` visible en inicio.
- [x] Logo placeholder de aplicación visible; Viva1A muestra su logo oficial en el botón.
- [x] Viva1A activa y 4 empresas con `Próximamente`.
- [x] Catálogo de hojas viene de la API, no de una lista fija en el frontend.
- [x] Cada hoja abre en la versión más reciente.
- [x] Selector de versión cambia los datos sin perder la hoja.
- [x] Filtros combinados, chips, limpiar y URL sincronizada.
- [x] Historial muestra ID carga, versión, fecha, empresa, usuario y estado.
- [ ] Modal de carga funciona en 4 pasos con SMTP en modo `log`.
- [x] Estados de carga, vacío y error en cada vista.
- [x] Sin colores crudos, sin `space-y-*`, sin sombras decorativas.
- [x] Teclado, contraste, foco visible y `prefers-reduced-motion`.
- [x] Sin errores de consola ni scroll horizontal de página en 360 px, 768 px y 1440 px.
