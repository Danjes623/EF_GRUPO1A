import { mkdirSync } from "node:fs";
import { construirApp } from "./app.js";
import { env } from "./config/env.js";
import { crearConexion } from "./db/conexion.js";
import { aplicarMigraciones } from "./db/migraciones.js";

mkdirSync(env.archivosDir, { recursive: true });
mkdirSync(env.tmpDir, { recursive: true });

const db = crearConexion();
aplicarMigraciones(db);

const app = await construirApp(db);

const cerrar = async (): Promise<void> => {
  await app.close();
  db.close();
};

process.once("SIGINT", () => {
  void cerrar().then(() => process.exit(0));
});
process.once("SIGTERM", () => {
  void cerrar().then(() => process.exit(0));
});

try {
  await app.listen({ port: env.port, host: env.host });
} catch (error) {
  app.log.error(error);
  db.close();
  process.exit(1);
}
