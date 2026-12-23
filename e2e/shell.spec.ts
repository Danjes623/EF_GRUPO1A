import { expect, test } from "@playwright/test";

const EMPRESAS_MOCK = {
  empresas: [
    {
      slug: "viva1a",
      nombre: "Viva1A",
      logoArchivo: "/logos/viva1a.svg",
      logoAlt: "Logo de Viva1A",
      activa: true,
      orden: 1,
      proximamente: false,
      resumen: {
        versionVigente: "V872026",
        fechaUltimaCarga: "2026-12-22T15:20:00.000Z",
        totalRegistros: 669,
        totalVersiones: 19,
        totalHojas: 4
      }
    },
    ...[2, 3, 4, 5].map((numero) => ({
      slug: `empresa-${numero}`,
      nombre: `Empresa ${numero}`,
      logoArchivo: `/logos/empresa-${numero}.svg`,
      logoAlt: `Logo de Empresa ${numero}`,
      activa: false,
      orden: numero,
      proximamente: true,
      resumen: null
    }))
  ]
};

test("muestra la vista de inicio con branding, botones flotantes y resumen expandible", async ({
  page
}) => {
  const errores: string[] = [];
  page.on("console", (mensaje) => {
    if (mensaje.type() === "error") errores.push(mensaje.text());
  });

  await page.route("**/api/empresas", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(EMPRESAS_MOCK)
    })
  );

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Estructura Financiera Grupo1A" })
  ).toBeVisible();
  await expect(page.getByTestId("marca-aplicativo")).toBeVisible();

  const botonViva = page.getByRole("button", { name: "Viva1A, ver información" });
  await expect(botonViva).toBeVisible();
  await expect(botonViva).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: /próximamente/i })).toHaveCount(4);
  await expect(page.getByRole("link", { name: "Explorar estructura" })).toHaveCount(0);

  await botonViva.click();
  await expect(botonViva).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("V872026")).toBeVisible();
  await expect(page.getByText("669")).toBeVisible();
  await expect(page.getByText("19", { exact: true })).toBeVisible();
  await expect(page.getByText("4", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explorar estructura" })).toHaveAttribute(
    "href",
    "/empresa/viva1a"
  );

  const fondo = await page.evaluate(() =>
    getComputedStyle(document.body).getPropertyValue("--background").trim()
  );
  expect(fondo.toUpperCase()).toBe("#F6F9FF");

  const fuente = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(fuente).toContain("IBM Plex Sans");

  const sinScrollHorizontal = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
  );
  expect(sinScrollHorizontal).toBe(true);
  expect(errores).toEqual([]);
});
