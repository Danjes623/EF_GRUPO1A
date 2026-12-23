import { expect, test } from "@playwright/test";

test("flujo de consulta: inicio -> empresa -> hoja -> detalle -> historial", async ({
  page
}) => {
  const errores: string[] = [];
  page.on("console", (mensaje) => {
    if (mensaje.type() === "error") errores.push(mensaje.text());
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Viva1A, ver información" }).click();
  await page.getByRole("link", { name: "Explorar estructura" }).click();
  await expect(page).toHaveURL(/\/empresa\/viva1a$/);
  await expect(page.getByRole("heading", { name: "Viva1A", exact: true })).toBeVisible();

  await expect(page.getByRole("button", { name: /Regionales/ })).toBeVisible();
  await page.getByRole("button", { name: /Regionales/ }).click();
  await expect(page).toHaveURL(/hoja=regionales/);
  await expect(page.getByRole("heading", { name: "Regionales", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Tabla de Regionales" })).toBeVisible();
  await expect(page.getByText("139 registros").first()).toBeVisible();

  await page.getByRole("combobox", { name: "Seleccionar versión" }).click();
  await page.getByRole("option", { name: /V632025/ }).click();
  await expect(page).toHaveURL(/hoja=regionales/);
  await expect(page).toHaveURL(/version=V632025/);
  await expect(page.getByText("134 registros").first()).toBeVisible();

  const botonFiltros = page.getByRole("button", { name: /^Filtros/ });
  if (await botonFiltros.isVisible()) {
    await botonFiltros.click();
    await page
      .locator('[data-slot="drawer-content"]')
      .getByLabel("% mínimo")
      .fill("0.5");
    await page.getByRole("button", { name: "Ver resultados" }).click();
  } else {
    await page.getByLabel("% mínimo").fill("0.5");
  }
  await expect(page).toHaveURL(/porcentajeMin=0.5/);
  await expect(page.getByRole("button", { name: "Quitar filtro % mín." })).toBeVisible();
  await expect(page.getByText("111 registros").first()).toBeVisible();

  await page.getByRole("row", { name: /11010202/ }).first().click();
  await expect(page.getByText("Detalle del registro").first()).toBeVisible();
  await expect(page.getByText(/Fila Excel 13/).first()).toBeVisible();
  await expect(page.getByText(/C-000001 \/ V632025/).first()).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Historial" }).click();
  await expect(page.getByText("Historial de cargas - Viva1A").first()).toBeVisible();
  await expect(page.getByText("C-000019").first()).toBeVisible();

  expect(errores).toEqual([]);
});

test("cambio de versión conserva la hoja", async ({ page }) => {
  await page.goto("/empresa/viva1a?hoja=regionales");
  await expect(page.getByRole("heading", { name: "Regionales", exact: true })).toBeVisible();

  await page.getByRole("combobox", { name: "Seleccionar versión" }).click();
  await page.getByRole("option", { name: /V632025/ }).click();

  await expect(page).toHaveURL(/hoja=regionales/);
  await expect(page).toHaveURL(/version=V632025/);
  await expect(page.getByText("134 registros").first()).toBeVisible();
});

test("búsqueda sin tildes actualiza la URL y permite limpiar filtros", async ({ page }) => {
  await page.goto("/empresa/viva1a?hoja=cuentas-medicas");
  await expect(page.getByRole("heading", { name: "Cuentas Médicas", exact: true })).toBeVisible();

  const input = page.getByLabel("Buscar en esta hoja");
  await input.fill("IMAGENOLOGIA");
  await expect(page).toHaveURL(/q=IMAGENOLOGIA/);
  await expect(page.getByText(/Imagenolog[ií]a/i).first()).toBeVisible();

  await page.getByRole("button", { name: "Limpiar filtros" }).first().click();
  await expect(page).not.toHaveURL(/q=/);
});

test("filtros sin resultados muestran estado vacío y permiten limpiar", async ({ page }) => {
  await page.goto("/empresa/viva1a?hoja=regionales");
  await expect(page.getByRole("heading", { name: "Regionales", exact: true })).toBeVisible();

  const input = page.getByLabel("Buscar en esta hoja");
  await input.fill("ZZZZNOEXISTE");
  await expect(page).toHaveURL(/q=ZZZZNOEXISTE/);
  await expect(page.getByText("No hay registros con estos filtros")).toBeVisible();

  await page.getByRole("button", { name: "Limpiar filtros" }).last().click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(page.getByRole("table", { name: "Tabla de Regionales" })).toBeVisible();
});
