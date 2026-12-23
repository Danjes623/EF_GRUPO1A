---
name: "Libro Contable Editorial — Grupo1A"
description: "Sistema visual editorial contable de alta precisión para consulta financiera interna de Grupo1A: papel cálido, tinta espresso, acento salvia y cifras tabulares monoespaciadas."
---

## Overview

El sistema visual **Libro Contable Editorial** transforma *Estructura Financiera Grupo1A* en una herramienta de consulta financiera con la serenidad, el rigor y la claridad de un libro mayor impreso. Está diseñado para analistas financieros, personal administrativo y dirección que consultan estructuras densas por empresa, hoja y versión de forma frecuente.

La estética evita el ruido de los dashboards SaaS genéricos: prescinde de gradientes decorativos, sombras flotantes innecesarias y tarjetas ornamentales. En su lugar, organiza la información mediante **superficies de papel tonal**, **filetes tipográficos de 1 px**, **jerarquía editorial en serif y grotesca técnica**, y **cifras tabulares monoespaciadas**.

## Colors

La paleta parte de los colores institucionales del logotipo de **Viva1A IPS**: azul cerúleo (`#2896D3`) y verde hoja (`#6EA819`), adaptados a la sobriedad de un libro contable editorial. El fondo adopta un papel frío archivistico (`#F6F9FF`) con hojas contables en blanco puro (`#FFFFFF`), tinta principal azul cerúleo profundo (`#00628F`), verde hoja editorial (`#416900`) reservado para estados `Actual` y selección activa, y acento cerúleo (`#2896D3`) para barras de porcentaje y marcadores de índice.

- **Primary (Cerúleo Profundo):** Encabezados, acciones principales, bordes activos y texto de máxima jerarquía.
- **Secondary (Verde Hoja Editorial):** Estado `Actual`, tarjeta de hoja seleccionada y confirmaciones de carga.
- **Accent (Azul Viva1A):** Barras de proporción porcentual (`% estructura`) y marcadores de índice contable.
- **Error / Warning:** Exclusivos para estados de error con reintento, avisos de reemplazo de versión y registros reemplazados.

```yaml
colors:
  accent: "#2896D3"
  on-accent: "#272727"
  accent-container: "#E6F2FF"
  on-accent-container: "#00344E"
  success: "#416900"
  on-success: "#FFFFFF"
  success-container: "#E2F5C4"
  on-success-container: "#1F3700"
  warning: "#805200"
  on-warning: "#FFFFFF"
  warning-container: "#FFECD1"
  on-warning-container: "#462B00"
  light:
    primary: "#00628F"
    on-primary: "#FFFFFF"
    primary-container: "#007CB3"
    on-primary-container: "#FCFCFF"
    secondary: "#416900"
    on-secondary: "#FFFFFF"
    secondary-container: "#E2F5C4"
    on-secondary-container: "#1F3700"
    tertiary: "#805200"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A16800"
    on-tertiary-container: "#FFFBFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F6F9FF"
    on-background: "#181C20"
    surface: "#F6F9FF"
    surface-dim: "#D7DADF"
    surface-bright: "#F6F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F4F9"
    surface-container: "#EBEEF3"
    surface-container-high: "#E5E8EE"
    surface-container-highest: "#DFE3E8"
    on-surface: "#181C20"
    surface-variant: "#DBE3ED"
    on-surface-variant: "#3F4850"
    outline: "#6F7881"
    outline-variant: "#BFC7D1"
    inverse-surface: "#2D3135"
    inverse-on-surface: "#EEF1F6"
    inverse-primary: "#8BCEFF"
  dark:
    primary: "#8BCEFF"
    on-primary: "#00344E"
    primary-container: "#2D99D6"
    on-primary-container: "#002A40"
    secondary: "#9AD849"
    on-secondary: "#1F3700"
    secondary-container: "#67A00E"
    on-secondary-container: "#152700"
    tertiary: "#FFB958"
    on-tertiary: "#462B00"
    tertiary-container: "#C6820F"
    on-tertiary-container: "#3A2200"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101418"
    on-background: "#DFE3E8"
    surface: "#101418"
    surface-dim: "#101418"
    surface-bright: "#353A3E"
    surface-container-lowest: "#0A0F12"
    surface-container-low: "#181C20"
    surface-container: "#1C2024"
    surface-container-high: "#262A2E"
    surface-container-highest: "#313539"
    on-surface: "#DFE3E8"
    surface-variant: "#3F4850"
    on-surface-variant: "#BFC7D1"
    outline: "#89929B"
    outline-variant: "#3F4850"
    inverse-surface: "#DFE3E8"
    inverse-on-surface: "#2D3135"
    inverse-primary: "#006492"
```

## Typography

La jerarquía tipográfica combina **Newsreader** para títulos editoriales de pantalla y entidad, **IBM Plex Sans** para controles, etiquetas y texto tabular legible, e **IBM Plex Mono** para códigos de sucursal, proyecto, área, versiones (`V872026`), IDs de carga (`C-000019`) y porcentajes con `tabular-nums`.

Todos los iconos vectoriales pertenecen exclusivamente a la familia **Material Symbols Outlined** (`weight: 400`, `optical size: 20/24`). Nunca se utilizan emojis.

```yaml
typography:
  display-lg:
    fontFamily: "Newsreader"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Newsreader"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-lg:
    fontFamily: "Newsreader"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Newsreader"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "IBM Plex Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

El sistema sigue una retícula fluida en móvil (`360px`–`390px`) y tableta (`768px`) y un contenedor de ancho máximo (`1360px`) en escritorio amplio (`1440px`), con una escala estricta basada en `4px` y `8px`.

- **Escritorio (1440 px):** Márgenes laterales de `32px`, 4 columnas para las tarjetas de catálogo de hojas, barra superior de `56px` y visor de tabla a ancho completo con scroll horizontal contenido exclusivamente dentro del contenedor de la tabla.
- **Tableta (768 px):** Márgenes de `24px`, tarjetas de hojas en retícula `2x2` y filtros en dos columnas.
- **Móvil (360 px):** Márgenes de `16px`, sin scroll horizontal de página; primera columna de la tabla fija (`sticky left-0`), botones y controles con área táctil mínima de `44 × 44 px`, y paneles de historial, detalle y filtros presentados en drawer inferior.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 32px
  page-margin-mobile: 16px
```

## Elevation & Depth

El sistema prescinde por completo de sombras paralelas (`box-shadow`) en tarjetas y paneles en reposo. La profundidad se construye mediante **capas tonales de papel** (`surface` `#FCF9F4` → `surface-container-low` `#F6F3EE` → `surface-container-lowest` `#FFFFFF`) y **filetes de 1 px** (`outline-variant` `#D4C3BB`). Los paneles superpuestos (Sheet lateral, Drawer inferior y Modal de carga) se separan del fondo mediante un scrim neutro (`rgba(28, 28, 25, 0.36)`) y un borde nítido de `1px`.

## Shapes

Geometría de libro contable preciso: esquinas contenidas (`4px`–`6px`) en tarjetas, celdas, botones de acción y campos de formulario; radio completo (`9999px`) reservado exclusivamente para los botones pill flotantes de empresas en el inicio y las insignias de estado o chips de filtro activo.

```yaml
rounded:
  xs: 2px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

El movimiento es sobrio, rápido y funcional. La apertura de la tarjeta de resumen de `Viva1A` en el inicio y la apertura de paneles laterales o drawers inferiores utilizan transiciones cortas de opacidad y desplazamiento suave, respetando estrictamente `@media (prefers-reduced-motion: reduce)` para desactivar animaciones cuando el usuario lo solicite.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Idioma:** Español neutro corporativo (Colombia), con zona horaria explícita de Bogotá para fechas de carga.
- **Etiquetas y verbos:** Verbos activos en botones (`Explorar estructura`, `Cargar Excel`, `Limpiar filtros`, `Reintentar consulta`, `Ver todo`), etiquetas estables sin jerga ni adornos.
- **Cifras y fechas:** Códigos (`11010202`, `V872026`, `C-000019`) y porcentajes (`98,4 %`, `100 %`) siempre en `IBM Plex Mono` con `tabular-nums`. Fechas en formato `22 dic 2026, 16:21` (Bogotá).
- **Estados:** Mensajes claros, breves y accionables para carga (esqueleto), error (con botón de reintento), versión sin hoja, filtros sin resultados y hoja vacía.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Drawer** → `@components/drawer.html` — `drawer-left`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`

## Do's and Don'ts

- **Sí:** Usar filetes de 1 px, fondo pergamino `#FCF9F4`, hojas blancas `#FFFFFF`, tipografía `Newsreader` + `IBM Plex Sans` + `IBM Plex Mono` y `tabular-nums`.
- **Sí:** Mantener área táctil mínima de `44 × 44 px` en móvil, foco visible (`ring-2 ring-light-primary`), contraste WCAG AA y anuncios `aria-live="polite"`.
- **No:** Usar gradientes decorativos, sombras `drop-shadow` innecesarias, glassmorphism (`backdrop-blur`), emojis o múltiples familias de iconos.
- **No:** Permitir scroll horizontal en el viewport de página; solo el contenedor de la tabla puede desplazarse horizontalmente.
- **No:** Reutilizar la paleta verde-azulada anterior (`#0F5257`).
