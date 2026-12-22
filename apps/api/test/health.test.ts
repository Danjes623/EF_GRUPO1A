import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import { construirApp } from "../src/app.js";
import { crearConexion } from "../src/db/conexion.js";

describe("GET /api/health", () => {
  let app: FastifyInstance | undefined;
  let db: DatabaseSync | undefined;

  afterEach(async () => {
    await app?.close();
    db?.close();
  });

  it("responde estado ok y baseDatos ok", async () => {
    db = crearConexion(":memory:");
    app = await construirApp(db);

    const respuesta = await app.inject({ method: "GET", url: "/api/health" });

    expect(respuesta.statusCode).toBe(200);
    expect(respuesta.json()).toMatchObject({
      estado: "ok",
      baseDatos: "ok",
      version: "0.1.0"
    });
  });
});
