# 06 - UI/UX

## 1. Dirección visual

Concepto: **libro contable clínico**. La estructura financiera de un grupo de salud se presenta como un libro de cuentas ordenado: cifras monoespaciadas, líneas finas, secciones claras y jerarquía tipográfica fuerte. No es una plantilla SaaS de tarjetas iguales con degradados.

- **Inicio**: los 5 logos son el elemento memorable. Ocupan una banda de identidad horizontal sobre fondo claro con una línea de base petróleo. Debajo, el título `Estructura Financiera Grupo1A` y el selector de empresas.
- **Viva1A**: tarjeta principal más ancha que las demás, con datos vivos de la versión vigente. Las cuatro empresas próximas se muestran como fichas sobrias con etiqueta `Próximamente`.
- **Empresa**: las hojas se presentan como fichas de índice de un libro: etiqueta, conteo, versión más reciente y una línea de porcentaje de participación. No son pestañas genéricas.
- **Hoja**: el visor es una tabla contable con encabezado fijo, códigos en monoespaciada y porcentaje representado con una barra fina ámbar más el valor exacto.
- El resto de la interfaz es silencioso: sin sombras fuertes, sin gradientes decorativos, sin emojis.

## 2. Tokens de diseño

### 2.1 Color

| Token | Valor | Uso |
|---|---|---|
| `--background` | `#F3F6F5` | Fondo general (niebla clínica, no crema). |
| `--foreground` | `#0D2430` | Texto principal (tinta). |
| `--card` | `#FFFFFF` | Superficie de tarjetas y tabla. |
| `--card-foreground` | `#0D2430` | Texto sobre tarjeta. |
| `--primary` | `#0B5563` | Acciones principales, enlaces, banda de identidad (petróleo). |
| `--primary-foreground` | `#F7FBFB` | Texto sobre primario. |
| `--primary-hover` | `#08424E` | Hover de primario. |
| `--accent` | `#C97A12` | Acento ámbar: versión vigente, barras de porcentaje, foco de atención. |
| `--accent-foreground` | `#1B1203` | Texto sobre ámbar. |
| `--secondary` | `#E3ECEB` | Fondos secundarios, chips. |
| `--secondary-foreground` | `#17323D` | Texto sobre secundario. |
| `--muted` | `#E9F0EF` | Fondos apagados. |
| `--muted-foreground` | `#4E6670` | Texto secundario. |
| `--border` | `#CFDDDC` | Bordes y divisores. |
| `--input` | `#B9CBCA` | Borde de campos. |
| `--ring` | `#0B5563` | Anillo de foco. |
| `--destructive` | `#B42318` | Errores y acciones destructivas. |
| `--success` | `#1C7C54` | Confirmación. |
| `--warning` | `#9A6700` | Advertencias. |

Contraste mínimo AA (4.5:1) en texto. `--accent` sobre blanco se usa para texto grande o elementos gráficos; para texto pequeño usar `#8A5306`.

### 2.2 Tipografía

| Rol | Familia | Uso |
|---|---|---|
| Display / títulos | `Red Hat Display` (600, 700) | Título de vista, nombre de empresa, encabezados de hoja. |
| Cuerpo / interfaz | `Commissioner` (400, 500, 600) | Texto, botones, etiquetas, filtros. |
| Monoespaciada | `Reddit Mono` (400, 500) | Códigos, versiones, IDs de carga, porcentajes, fechas de historial. |

Escala:

| Token | Tamaño / interlineado | Uso |
|---|---|---|
| `text-xs` | 12 / 16 | Etiquetas de apoyo, metadatos. |
| `text-sm` | 14 / 20 | Cuerpo de tabla, filtros. |
| `text-base` | 16 / 24 | Cuerpo principal. |
| `text-lg` | 18 / 28 | Subtítulos. |
| `text-2xl` | 24 / 32 | Encabezados de sección. |
| `text-4xl` | 36 / 40 | Título de inicio. |
| `text-5xl` | 48 / 52 | Título de inicio en escritorio. |

Reglas: sin mayúsculas decorativas en etiquetas. Sin numeración decorativa de secciones. Sin acentuar una sola palabra del titular con otro color.

### 2.3 Espaciado, radios y bordes

- Escala de espaciado: 4, 8, 12, 16, 24, 32, 48, 64 px.
- Contenedor máximo: 1280 px con padding lateral de 20 px móvil y 40 px escritorio.
- Radios: `--radius-sm: 4px` (campos, badges), `--radius-md: 8px` (botones, tarjetas de hoja), `--radius-lg: 14px` (contenedor principal de empresa).
- Bordes: 1 px `--border`. Sin sombras decorativas; solo `shadow-sm` en diálogos y menús desplegables.

### 2.4 Movimiento

- Una sola entrada orquestada en inicio: banda de logos y título aparecen con desplazamiento vertical leve de 8 px y opacidad, 320 ms.
- Transiciones de hover y foco: 120 ms.
- Cambio de hoja o versión: indicador de carga en tabla, sin animaciones de página.
- Diálogo de carga: transición de 160 ms.
- Todo respeta `prefers-reduced-motion: reduce`.

## 3. Arquitectura de información

```
Inicio (/)
 ├─ Banda de 5 logos
 ├─ Título "Estructura Financiera Grupo1A"
 └─ Empresas
     └─ Viva1A (/empresa/viva1a)
         ├─ Resumen de versión vigente
         ├─ Tarjetas de hojas (catálogo)
         │   └─ Hoja (/empresa/viva1a/hoja/regionales?version=V872026)
         │       ├─ Selector de versión
         │       ├─ Filtros y búsqueda
         │       ├─ Tabla paginada
         │       └─ Panel de detalle de fila
         ├─ Historial (/empresa/viva1a/historial o panel)
         └─ Cargar Excel (diálogo modal)
```

Rutas web:

| Ruta | Vista |
|---|---|
| `/` | Inicio con logos y empresas. |
| `/empresa/:slugEmpresa` | Empresa con tarjetas de hojas, historial y botón de carga. |
| `/empresa/:slugEmpresa/hoja/:slugHoja` | Visor de hoja. Query `version` opcional. |
| `/empresa/:slugEmpresa/historial` | Historial completo. |

- La URL conserva hoja, versión y filtros seleccionados (`version`, `q`, `sucursal`, `proyecto`, `area`, `centro`, `regional`, `zonal`, `asegurador`, `page`).
- Recargar la página restaura el mismo estado.

## 4. Wireframes

### 4.1 Inicio (escritorio)

```
+----------------------------------------------------------------------+
|  [Logo 1]  [Logo 2]  [Logo 3]  [Logo 4]  [Logo 5]                    |
+======================================================================+
|                                                                      |
|  Estructura Financiera Grupo1A                                       |
|  Consulta las hojas de estructura financiera por empresa y versión.  |
|                                                                      |
|  +---------------------------------------+  +---------------------+  |
|  | Viva1A                                |  | Empresa 2           |  |
|  | Versión vigente V872026               |  | Próximamente        |  |
|  | 19 versiones · 4 hojas · última carga |  +---------------------+  |
|  | [Explorar estructura]                 |  | Empresa 3           |  |
|  +---------------------------------------+  | Próximamente        |  |
|                                             +---------------------+  |
|                                             | Empresa 4 ...       |  |
|                                             +---------------------+  |
+----------------------------------------------------------------------+
```

### 4.2 Empresa Viva1A

```
+----------------------------------------------------------------------+
| Inicio / Viva1A                                     [Cargar Excel]   |
+----------------------------------------------------------------------+
| Versión vigente V872026 · 4 hojas · 669 registros                    |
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

La numeración `01..04` es índice real del catálogo de hojas, no decoración.

### 4.3 Visor de hoja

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

### 4.4 Historial

```
+----------------------------------------------------------------------+
| Historial de cargas - Viva1A                          [Filtro estado] |
+----------------------------------------------------------------------+
| ID carga | Versión | Fecha (Bogotá) | Empresa | Usuario | Estado      |
| C-000020 | V872026 | 22/12/2026 15:00| Viva1A | Ana P.  | Vigente     |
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

- Banda de 5 logos: imagen + nombre alternativo. Logos placeholder en `apps/web/public/logos/` como SVG monocromos con monograma.
- Título exacto `Estructura Financiera Grupo1A`.
- Tarjeta Viva1A: activa, clicable, muestra versión vigente, total de versiones, hojas y última carga. Botón `Explorar estructura`.
- Tarjetas de otras empresas: deshabilitadas, etiqueta `Próximamente`, sin acción.
- Estado sin datos: Viva1A muestra `Aún no hay cargas` y botón `Cargar Excel`.
- La banda de logos es decorativa en el título de accesibilidad; cada logo tiene `alt` con nombre de empresa.

### 5.2 Empresa

- Encabezado con migas de pan, nombre y botón `Cargar Excel` (icono de candado).
- Resumen de versión vigente: versión, fecha de última carga, total de registros y número de hojas.
- Tarjetas de hojas del catálogo con etiqueta, cantidad de registros de la versión más reciente y última versión donde existe.
- Hoja sin datos en la versión vigente: tarjeta con estado `Sin datos en Vxxxx` y enlace para abrir en la última versión que la contiene.
- Historial reciente: últimas 5 cargas con enlace `Ver todo`.
- Botón `Cargar Excel` visible siempre. Si la empresa está inactiva, todo el flujo de carga queda deshabilitado.

### 5.3 Visor de hoja

- Título de hoja como encabezado principal.
- Selector de versión: muestra versiones vigentes que contienen la hoja, con la más reciente preseleccionada. Etiqueta `Versión`.
- Al cambiar versión: se conservan hoja y filtros compatibles; los filtros sin valores en la nueva versión se limpian con aviso.
- Búsqueda con debounce de 250 ms.
- Filtros por campo según hoja y valores disponibles (`facetas`). Los filtros de sucursal, proyecto, área y centro son listas con búsqueda interna y código + nombre.
- Chips de filtros activos con botón de quitar. Botón `Limpiar filtros`.
- Tabla: encabezado fijo al hacer scroll, filas de 44 px, códigos en `Reddit Mono`, porcentaje con barra fina ámbar y valor exacto (`45 %`).
- Clic o Enter en fila abre panel lateral de detalle con todos los campos, `seccion`, `fila_excel`, carga y hoja.
- Paginación inferior con página actual, total de páginas y selector de tamaño (25, 50, 100).
- Estados:
  - Cargando: esqueleto de tabla.
  - Error: alerta con botón `Reintentar`.
  - Hoja inexistente en la versión: estado vacío `Esta versión no incluye la hoja Proceso Especiales` y botón `Ver versión Vxxxx`.
  - Filtros sin resultados: estado vacío `No hay registros con estos filtros` y botón `Limpiar filtros`.
- En móvil: filtros se abren en panel inferior (`Sheet`); tabla con scroll horizontal y primera columna fija; detalle en panel inferior.

### 5.4 Historial

- Tabla con columnas: ID carga, versión, fecha (Bogotá), empresa, usuario, estado, registros.
- Filtro por estado: `Todas`, `Vigentes`, `Reemplazadas`.
- Estado de carga como `Badge`: `Vigente` en primario, `Reemplazada` en secundario.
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
| Historial de versión vigente | `Badge`. |
| Pestañas | No se usan para hojas. Las hojas son tarjetas de catálogo. |

Reglas:

- Usar colores semánticos (`bg-background`, `text-muted-foreground`, `bg-primary`). No colores crudos de Tailwind.
- Layout con `flex` y `gap-*`. No `space-x-*` ni `space-y-*`.
- `size-*` para dimensiones iguales.
- Diálogos y sheets siempre con título; si es visualmente oculto, `sr-only`.
- Iconos de Lucide importados como componentes, sin tamaños manuales dentro de botones.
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
- Navegación completa por teclado: logos no interactivos no reciben foco; tarjetas de empresa activas son botones o enlaces; filas de tabla son enfocables con Enter para abrir detalle.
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
| `< 640px` | Una columna. Banda de logos con scroll horizontal o dos filas. Tarjetas de hojas apiladas. Filtros en Drawer. Tabla con scroll horizontal y primera columna fija. |
| `640px - 1023px` | Dos columnas para hojas y empresas. Filtros en dos filas. |
| `>= 1024px` | Layout de escritorio. Cuatro tarjetas de hojas en grilla de 2 x 2 o 4 columnas según ancho. Panel de detalle lateral. |

Sin scroll horizontal de página en ningún ancho. Los contenedores de tabla manejan su propio scroll.

## 10. Checklist visual previo a entrega

- [ ] Título exacto `Estructura Financiera Grupo1A` visible en inicio.
- [ ] 5 logos visibles con `alt`.
- [ ] Viva1A activa y 4 empresas con `Próximamente`.
- [ ] Catálogo de hojas viene de la API, no de una lista fija en el frontend.
- [ ] Cada hoja abre en la versión más reciente.
- [ ] Selector de versión cambia los datos sin perder la hoja.
- [ ] Filtros combinados, chips, limpiar y URL sincronizada.
- [ ] Historial muestra ID carga, versión, fecha, empresa, usuario y estado.
- [ ] Modal de carga funciona en 4 pasos con SMTP en modo `log`.
- [ ] Estados de carga, vacío y error en cada vista.
- [ ] Sin colores crudos, sin `space-y-*`, sin sombras decorativas.
- [ ] Teclado, contraste, foco visible y `prefers-reduced-motion`.
- [ ] Sin errores de consola ni scroll horizontal de página en 360 px, 768 px y 1440 px.
