import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import { VERSION_API } from "@estructura/shared";

export function registrarRutaSalud(app: FastifyInstance, db: DatabaseSync): void {
  app.get("/api/health", async (_request, reply) => {
    const hora = new Date().toISOString();

    try {
      db.prepare("SELECT 1 AS ok").get();
      return reply.code(200).send({
        estado: "ok",
        baseDatos: "ok",
        version: VERSION_API,
        hora
      });
    } catch (error) {
      const detalle = error instanceof Error ? error.message : "Error desconocido";
      return reply.code(503).send({
        estado: "degradado",
        baseDatos: "error",
        version: VERSION_API,
        hora,
        detalle
      });
    }
  });
}
