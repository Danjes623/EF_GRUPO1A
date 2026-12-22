import { expect, test } from "@playwright/test";

test("muestra el shell base con tokens y fuentes aplicadas", async ({ page }) => {
  const errores: string[] = [];
  page.on("console", (mensaje) => {
    if (mensaje.type() === "error") errores.push(mensaje.text());
  });

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Estructura Financiera Grupo1A" })
  ).toBeVisible();

  const fondo = await page.evaluate(() =>
    getComputedStyle(document.body).getPropertyValue("--background").trim()
  );
  expect(fondo.toUpperCase()).toBe("#F3F6F5");

  const fuente = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(fuente).toContain("Commissioner");

  expect(errores).toEqual([]);
});
