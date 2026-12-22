CREATE TABLE cargas_pendientes (
  validacion_id TEXT PRIMARY KEY,
  cedula TEXT NOT NULL,
  empresa_id INTEGER NOT NULL REFERENCES empresas(id),
  archivo_hash TEXT NOT NULL,
  archivo_nombre TEXT NOT NULL,
  ruta_temporal TEXT NOT NULL,
  version TEXT NOT NULL,
  version_num INTEGER NOT NULL,
  resultado_json TEXT NOT NULL,
  advertencias_json TEXT,
  requiere_reemplazo INTEGER NOT NULL DEFAULT 0 CHECK (requiere_reemplazo IN (0, 1)),
  creada_en TEXT NOT NULL,
  expira_en TEXT NOT NULL
);

CREATE INDEX ix_cargas_pendientes_expira ON cargas_pendientes (expira_en);

CREATE TABLE otp_codigos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cedula TEXT NOT NULL,
  correo_destino TEXT NOT NULL,
  codigo_hash TEXT NOT NULL,
  creado_en TEXT NOT NULL,
  expira_en TEXT NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0,
  usado_en TEXT,
  invalidado_en TEXT
);

CREATE INDEX ix_otp_cedula_fecha ON otp_codigos (cedula, creado_en DESC);
CREATE INDEX ix_otp_expira ON otp_codigos (expira_en);

CREATE TABLE autorizaciones_carga (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  cedula TEXT NOT NULL,
  empresa_id INTEGER NOT NULL REFERENCES empresas(id),
  creada_en TEXT NOT NULL,
  expira_en TEXT NOT NULL,
  usada_en TEXT,
  validacion_id TEXT
);

CREATE INDEX ix_autorizaciones_expira ON autorizaciones_carga (expira_en);

CREATE TABLE eventos_auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL,
  evento TEXT NOT NULL,
  cedula TEXT,
  empresa_id INTEGER REFERENCES empresas(id),
  id_carga TEXT REFERENCES cargas(id_carga),
  version TEXT,
  detalle_json TEXT
);

CREATE INDEX ix_eventos_fecha ON eventos_auditoria (fecha DESC);
CREATE INDEX ix_eventos_carga ON eventos_auditoria (id_carga);
