import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env, RAIZ_REPO } from "../apps/api/src/config/env.js";

const destinoArgumento = process.argv[2];
const marca = new Date().toISOString().replace(/[:.]/g, "-");
const destino = destinoArgumento
  ? resolve(process.cwd(), destinoArgumento)
  : resolve(RAIZ_REPO, "data/backups", `estructura-financiera-${marca}.sqlite`);

if (!existsSync(env.dbPath)) {
  console.error(`No existe la base de datos: ${env.dbPath}`);
  process.exit(1);
}

mkdirSync(dirname(destino), { recursive: true });

const db = new DatabaseSync(env.dbPath);
try {
  const rutaSql = destino.replaceAll("'", "''");
  db.exec(`VACUUM INTO '${rutaSql}'`);
  console.log(`Respaldo creado: ${destino}`);
} finally {
  db.close();
}
