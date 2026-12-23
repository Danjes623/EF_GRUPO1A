import { expect, test, type Page } from "@playwright/test";

async function sinScrollHorizontal(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
  );
}

async function objetivosMenoresA44(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const selector = 'a, button, input, select, textarea, [role="combobox"], [tabindex="0"]';
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((elemento) => {
        const rect = elemento.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        if (rect.bottom <= 0) return false;
        const estilo = getComputedStyle(elemento);
        return estilo.visibility !== "hidden" && estilo.display !== "none";
      })
      .map((elemento) => {
        const rect = elemento.getBoundingClientRect();
        return {
          nombre: (
            elemento.getAttribute("aria-label") ||
            elemento.textContent ||
            elemento.getAttribute("placeholder") ||
            elemento.tagName
          )
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 60),
          ancho: Math.round(rect.width),
          alto: Math.round(rect.height)
        };
      })
      .filter((item) => item.ancho < 44 || item.alto < 44)
      .map((item) => `${item.nombre} (${item.ancho}x${item.alto})`);
  });
}

async function fallosContraste(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    type Color = { r: number; g: number; b: number; a: number };
    const parsear = (color: string): Color | null => {
      const coincidencia = color.match(/rgba?\(([^)]+)\)/);
      if (!coincidencia) return null;
      const partes = coincidencia[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number);
      return {
        r: partes[0] ?? 0,
        g: partes[1] ?? 0,
        b: partes[2] ?? 0,
        a: partes[3] ?? 1
      };
    };
    const componer = (frente: Color, fondo: Color): Color => ({
      r: frente.r * frente.a + fondo.r * (1 - frente.a),
      g: frente.g * frente.a + fondo.g * (1 - frente.a),
      b: frente.b * frente.a + fondo.b * (1 - frente.a),
      a: 1
    });
    const luminancia = ({ r, g, b }: Color): number => {
      const canales = [r, g, b]
        .map((valor) => valor / 255)
        .map((valor) =>
          valor <= 0.03928 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4
        );
      return 0.2126 * (canales[0] ?? 0) + 0.7152 * (canales[1] ?? 0) + 0.0722 * (canales[2] ?? 0);
    };
    const contraste = (a: Color, b: Color): number => {
      const l1 = luminancia(a);
      const l2 = luminancia(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const fondoDe = (elemento: Element): Color => {
      const cadena: Element[] = [];
      for (let actual: Element | null = elemento; actual; actual = actual.parentElement) {
        cadena.push(actual);
      }
      let fondo: Color = { r: 255, g: 255, b: 255, a: 1 };
      for (const actual of cadena.reverse()) {
        const color = parsear(getComputedStyle(actual).backgroundColor);
        if (color && color.a > 0) fondo = componer(color, fondo);
      }
      return fondo;
    };

    const fallos: string[] = [];
    for (const elemento of document.querySelectorAll<HTMLElement>("body *")) {
      if (elemento.closest("[disabled]")) continue;
      const texto = [...elemento.childNodes]
        .filter((nodo) => nodo.nodeType === Node.TEXT_NODE)
        .map((nodo) => nodo.textContent ?? "")
        .join("")
        .trim();
      if (!texto) continue;
      const estilo = getComputedStyle(elemento);
      const rect = elemento.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0 || estilo.visibility === "hidden") continue;
      const frente = parsear(estilo.color);
      if (!frente) continue;
      const fondo = fondoDe(elemento);
      const razon = contraste(componer(frente, fondo), fondo);
      if (razon < 4.5) {
        fallos.push(`${texto.slice(0, 40)} (${razon.toFixed(2)}:1)`);
      }
    }
    return fallos;
  });
}

test("sin errores de consola ni scroll horizontal en 360, 768 y 1440 px", async ({
  page
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Cobertura única en Chromium con tres viewports");
  const errores: string[] = [];
  page.on("console", (mensaje) => {
    if (mensaje.type() === "error") errores.push(mensaje.text());
  });
  page.on("pageerror", (error) => errores.push(String(error)));

  for (const ancho of [360, 768, 1440]) {
    await page.setViewportSize({ width: ancho, height: ancho === 360 ? 800 : 900 });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Estructura Financiera Grupo1A" })
    ).toBeVisible();
    await expect(page.getByTestId("marca-aplicativo")).toBeVisible();
    await page.getByRole("button", { name: "Viva1A, ver información" }).click();
    await expect(page.getByText("V872026")).toBeVisible();
    expect(await sinScrollHorizontal(page)).toBe(true);
    await testInfo.attach(`inicio-${ancho}.png`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png"
    });

    await page.goto("/empresa/viva1a?hoja=regionales");
    await expect(page.getByRole("table", { name: "Tabla de Regionales" })).toBeVisible();
    expect(await sinScrollHorizontal(page)).toBe(true);
    await testInfo.attach(`hoja-${ancho}.png`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png"
    });
  }

  expect(errores).toEqual([]);
});

test("objetivos táctiles, tabla fija y foco en móvil", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Cobertura única en Chromium con viewport móvil");
  await page.setViewportSize({ width: 360, height: 800 });

  await page.goto("/");
  await page.getByRole("button", { name: "Viva1A, ver información" }).click();
  await expect(page.getByRole("link", { name: "Explorar estructura" })).toBeVisible();
  await page.waitForTimeout(250);
  expect(await objetivosMenoresA44(page)).toEqual([]);

  await page.goto("/empresa/viva1a?hoja=regionales");
  await expect(page.getByRole("table", { name: "Tabla de Regionales" })).toBeVisible();
  expect(await objetivosMenoresA44(page)).toEqual([]);

  const tablaFija = await page.evaluate(() => {
    const tabla = document.querySelector<HTMLTableElement>(
      'table[aria-label="Tabla de Regionales"]'
    );
    const contenedor = tabla?.closest<HTMLElement>(".max-h-\\[70vh\\]");
    if (!tabla || !contenedor) return null;
    contenedor.scrollTop = 250;
    contenedor.scrollLeft = 220;
    const encabezado = tabla.querySelector<HTMLElement>("thead th");
    const fila = tabla.querySelector<HTMLElement>("tbody tr[tabindex='0']");
    const celda = fila?.querySelector<HTMLElement>("td");
    if (!encabezado || !celda) return null;
    const rectContenedor = contenedor.getBoundingClientRect();
    return {
      encabezadoArriba: Math.round(encabezado.getBoundingClientRect().top - rectContenedor.top),
      encabezadoIzquierda: Math.round(
        encabezado.getBoundingClientRect().left - rectContenedor.left
      ),
      primeraCeldaIzquierda: Math.round(celda.getBoundingClientRect().left - rectContenedor.left)
    };
  });
  expect(tablaFija).toEqual({
    encabezadoArriba: 0,
    encabezadoIzquierda: 0,
    primeraCeldaIzquierda: 0
  });

  await page.getByLabel("Buscar en esta hoja").fill("IMAGENOLOGIA");
  await expect(page).toHaveURL(/q=IMAGENOLOGIA/);
  const quitarFiltro = page.getByRole("button", { name: "Quitar filtro Búsqueda" });
  const cajaQuitar = await quitarFiltro.boundingBox();
  expect(cajaQuitar?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(cajaQuitar?.height ?? 0).toBeGreaterThanOrEqual(44);

  const botonFiltros = page.getByRole("button", { name: /^Filtros/ });
  await botonFiltros.focus();
  await botonFiltros.click();
  await expect(page.getByText("Filtros de Regionales").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.textContent ?? ""))
    .toContain("Filtros");

  const fila = page.locator("tbody tr[tabindex='0']").first();
  await fila.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Detalle del registro").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.tagName ?? ""))
    .toBe("TR");

  const historial = page.getByRole("button", { name: "Historial" }).first();
  await historial.focus();
  await historial.click();
  await expect(page.getByText("Historial de cargas - Viva1A").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.textContent ?? ""))
    .toContain("Historial");
});

test("teclado, contraste AA y movimiento reducido", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Cobertura única en Chromium");
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const animacion = await page.evaluate(() => {
    const elemento = document.querySelector<HTMLElement>(".animar-identidad");
    if (!elemento) return null;
    const estilo = getComputedStyle(elemento);
    return {
      nombre: estilo.animationName,
      duracion: estilo.animationDuration,
      transform: estilo.transform
    };
  });
  expect(animacion).toEqual({
    nombre: "entrada-opacidad",
    duracion: "0.18s",
    transform: "none"
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Estructura Financiera Grupo1A" })
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.textContent ?? ""))
    .toContain("Saltar al contenido principal");
  await page.keyboard.press("Tab");
  const focoViva = await page.evaluate(() => {
    const estilo = getComputedStyle(document.activeElement as HTMLElement);
    return {
      texto: document.activeElement?.textContent ?? "",
      ariaLabel: document.activeElement?.getAttribute("aria-label") ?? "",
      outline: estilo.outlineStyle,
      ancho: estilo.outlineWidth
    };
  });
  expect(focoViva.ariaLabel).toContain("Viva1A");
  expect(focoViva.outline).toBe("solid");
  expect(focoViva.ancho).toBe("2px");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Explorar estructura" })).toBeVisible();
  expect(await fallosContraste(page)).toEqual([]);

  await page.goto("/empresa/viva1a?hoja=regionales");
  await expect(page.getByRole("table", { name: "Tabla de Regionales" })).toBeVisible();
  expect(await fallosContraste(page)).toEqual([]);

  const historial = page.getByRole("button", { name: "Historial" }).first();
  await historial.focus();
  await historial.click();
  await expect(page.getByText("Historial de cargas - Viva1A").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.textContent ?? ""))
    .toContain("Historial");

  const fila = page.locator("tbody tr[tabindex='0']").first();
  await fila.focus();
  const focoFila = await page.evaluate(() => {
    const estilo = getComputedStyle(document.activeElement as HTMLElement);
    return { outline: estilo.outlineStyle, ancho: estilo.outlineWidth };
  });
  expect(focoFila).toEqual({ outline: "solid", ancho: "2px" });
  await page.keyboard.press("Enter");
  await expect(page.getByText("Detalle del registro").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.tagName ?? ""))
    .toBe("TR");
});
