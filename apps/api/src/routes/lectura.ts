import type { FastifyInstance, FastifyReply } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import {
  listarEmpresas,
  listarHojasEmpresa,
  listarVersionesHoja,
  obtenerResumenEmpresa
} from "../dominio/lectura/empresas.js";
import { ErrorLectura } from "../dominio/lectura/errores.js";
import {
  esquemaHistorialQuery,
  esquemaParamsEmpresa,
  esquemaParamsHoja,
  esquemaParamsRegistro,
  esquemaRegistrosQuery,
  validar
} from "../dominio/lectura/filtros.js";
import { consultarHistorial } from "../dominio/lectura/historial.js";
import { consultarRegistros, obtenerDetalleRegistro } from "../dominio/lectura/registros.js";

function responderError(reply: FastifyReply, error: unknown): boolean {
  if (!(error instanceof ErrorLectura)) return false;
  reply.code(error.estadoHttp).send({
    error: {
      codigo: error.codigo,
      mensaje: error.message,
      detalles: error.detalles
    }
  });
  return true;
}

export function registrarRutasLectura(app: FastifyInstance, db: DatabaseSync): void {
  app.get("/api/empresas", async (_request, reply) => {
    return reply.send(listarEmpresas(db));
  });

  app.get("/api/empresas/:slug/resumen", async (request, reply) => {
    try {
      const { slug } = validar(esquemaParamsEmpresa, request.params);
      return reply.send(obtenerResumenEmpresa(db, slug));
    } catch (error) {
      if (!responderError(reply, error)) throw error;
    }
  });

  app.get("/api/empresas/:slug/hojas", async (request, reply) => {
    try {
      const { slug } = validar(esquemaParamsEmpresa, request.params);
      return reply.send(listarHojasEmpresa(db, slug));
    } catch (error) {
      if (!responderError(reply, error)) throw error;
    }
  });

  app.get("/api/empresas/:slug/hojas/:hoja/versiones", async (request, reply) => {
    try {
      const { slug, hoja } = validar(esquemaParamsHoja, request.params);
      return reply.send(listarVersionesHoja(db, slug, hoja));
    } catch (error) {
      if (!responderError(reply, error)) throw error;
    }
  });

  app.get("/api/empresas/:slug/hojas/:hoja/registros", async (request, reply) => {
    try {
      const { slug, hoja } = validar(esquemaParamsHoja, request.params);
      const filtros = validar(esquemaRegistrosQuery, request.query);
      return reply.send(consultarRegistros(db, slug, hoja, filtros));
    } catch (error) {
      if (!responderError(reply, error)) throw error;
    }
  });

  app.get("/api/empresas/:slug/registros/:id", async (request, reply) => {
    try {
      const { slug, id } = validar(esquemaParamsRegistro, request.params);
      return reply.send(obtenerDetalleRegistro(db, slug, id));
    } catch (error) {
      if (!responderError(reply, error)) throw error;
    }
  });

  app.get("/api/empresas/:slug/historial", async (request, reply) => {
    try {
      const { slug } = validar(esquemaParamsEmpresa, request.params);
      const query = validar(esquemaHistorialQuery, request.query);
      return reply.send(consultarHistorial(db, slug, query));
    } catch (error) {
      if (!responderError(reply, error)) throw error;
    }
  });
}
