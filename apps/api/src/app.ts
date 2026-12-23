import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import { env } from "./config/env.js";
import { registrarRutaSalud } from "./routes/health.js";
import { registrarRutasLectura } from "./routes/lectura.js";

export async function construirApp(db: DatabaseSync): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.nodeEnv !== "test"
  });

  await app.register(helmet);
  await app.register(cors, { origin: env.webOrigin, credentials: true });
  await app.register(cookie);
  await app.register(rateLimit, { max: 300, timeWindow: "1 minute" });
  await app.register(multipart, {
    limits: { fileSize: env.maxArchivoMb * 1024 * 1024 }
  });

  registrarRutaSalud(app, db);
  registrarRutasLectura(app, db);

  return app;
}
