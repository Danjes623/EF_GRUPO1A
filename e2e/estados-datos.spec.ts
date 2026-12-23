import { expect, test } from "@playwright/test";

const HISTORIAL_ITEMS = [
  {
    idCarga: "C-000020",
    version: "V872026",
    versionNum: 872026,
    fechaCarga: "2026-12-22T15:20:00.000Z",
    empresa: { slug: "viva1a", nombre: "Viva1A" },
    usuarioNombre: "Ana P.",
    usuarioCedula: "***123",
    usuarioCorreo: "a***@correo.com",
    origen: "web",
    estado: "vigente",
    reemplazaA: "C-000019",
    reemplazadaPor: null,
    totalRegistros: 669,
    totalHojasImportadas: 4,
    totalHojasOmitidas: 1
  },
  {
    idCarga: "C-000019",
    version: "V872026",
    versionNum: 872026,
    fechaCarga: "2026-12-22T15:00:00.000Z",
    empresa: { slug: "viva1a", nombre: "Viva1A" },
    usuarioNombre: "Sistema (carga inicial)",
    usuarioCedula: "***456",
    usuarioCorreo: "s***@correo.com",
    origen: "inicial",
    estado: "reemplazada",
    reemplazaA: null,
    reemplazadaPor: "C-000020",
    totalRegistros: 669,
    totalHojasImportadas: 4,
    totalHojasOmitidas: 1
  }
];

const FACETAS_VACIAS = {
  sucursales: [],
  proyectos: [],
  areas: [],
  centros: [],
  regionales: [],
  zonales: [],
  aseguradores: [],
  secciones: []
};

test("historial muestra carga reemplazada y permite filtrar por estado", async ({ page }) => {
  await page.route("**/api/empresas/viva1a/historial*", async (route) => {
    const url = new URL(route.request().url());
    const estado = url.searchParams.get("estado");
    const items =
      estado === "reemplazada"
        ? HISTORIAL_ITEMS.filter((item) => item.estado === "reemplazada")
        : estado === "vigente"
          ? HISTORIAL_ITEMS.filter((item) => item.estado === "vigente")
          : HISTORIAL_ITEMS;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items,
        paginacion: {
          page: Number(url.searchParams.get("page") ?? "1"),
          pageSize: Number(url.searchParams.get("pageSize") ?? "10"),
          total: items.length,
          totalPaginas: 1
        }
      })
    });
  });

  await page.goto("/empresa/viva1a");
  await expect(page.getByRole("heading", { name: "Viva1A", level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Historial" }).first().click();
  await expect(page.getByText("Historial de cargas - Viva1A").first()).toBeVisible();
  await expect(
    page.getByText("Reemplazada por C-000020").filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("Reemplaza a C-000019").filter({ visible: true }).first()
  ).toBeVisible();

  await page.getByRole("combobox", { name: "Filtrar historial por estado" }).click();
  await page.getByRole("option", { name: "Reemplazadas" }).click();

  await expect(
    page.getByText("Reemplazada por C-000020").filter({ visible: true }).first()
  ).toBeVisible();
  await expect(page.getByText("Ana P.")).toHaveCount(0);
});

test("versión sin hoja muestra estado vacío y permite volver a la versión disponible", async ({
  page
}) => {
  await page.route("**/api/empresas/viva1a/hojas/regionales/versiones", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        hoja: { slug: "regionales", etiqueta: "Regionales", nombreHoja: "EF - REGIONALES" },
        versionVigente: "V872026",
        versiones: [
          {
            version: "V872026",
            versionNum: 872026,
            idCarga: "C-000019",
            fechaCarga: "2026-12-22T15:20:00.000Z",
            registros: 139
          }
        ]
      })
    });
  });

  await page.route("**/api/empresas/viva1a/hojas/regionales/registros*", async (route) => {
    const url = new URL(route.request().url());
    const version = url.searchParams.get("version") ?? "V872026";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        hoja: { slug: "regionales", etiqueta: "Regionales", nombreHoja: "EF - REGIONALES" },
        version,
        registros: [],
        paginacion: { page: 1, pageSize: 50, total: 0, totalPaginas: 0 },
        facetas: FACETAS_VACIAS
      })
    });
  });

  await page.goto("/empresa/viva1a?hoja=regionales&version=V632025");
  await expect(page.getByRole("heading", { name: "Regionales", exact: true })).toBeVisible();
  await expect(page.getByText("Esta versión no incluye la hoja Regionales")).toBeVisible();

  await page.getByRole("button", { name: "Ver versión V872026" }).click();
  await expect(page).toHaveURL(/hoja=regionales/);
  await expect(page).toHaveURL(/version=V872026/);
});
