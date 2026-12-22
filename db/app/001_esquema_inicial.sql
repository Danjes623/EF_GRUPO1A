CREATE TABLE empresas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  logo_archivo TEXT NOT NULL,
  logo_alt TEXT NOT NULL,
  activa INTEGER NOT NULL DEFAULT 0 CHECK (activa IN (0, 1)),
  orden INTEGER NOT NULL,
  creada_en TEXT NOT NULL
);

INSERT INTO empresas (slug, nombre, logo_archivo, logo_alt, activa, orden, creada_en)
VALUES
  ('viva1a', 'Viva1A', '/logos/viva1a.svg', 'Logo de Viva1A', 1, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('empresa-2', 'Empresa 2', '/logos/empresa-2.svg', 'Logo de Empresa 2', 0, 2, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('empresa-3', 'Empresa 3', '/logos/empresa-3.svg', 'Logo de Empresa 3', 0, 3, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('empresa-4', 'Empresa 4', '/logos/empresa-4.svg', 'Logo de Empresa 4', 0, 4, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('empresa-5', 'Empresa 5', '/logos/empresa-5.svg', 'Logo de Empresa 5', 0, 5, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

CREATE TABLE tipos_hoja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  empresa_id INTEGER NOT NULL REFERENCES empresas(id),
  nombre_hoja TEXT NOT NULL,
  etiqueta TEXT NOT NULL,
  slug TEXT NOT NULL,
  orden INTEGER NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  creado_en TEXT NOT NULL,
  UNIQUE (empresa_id, nombre_hoja),
  UNIQUE (empresa_id, slug)
);

CREATE INDEX ix_tipos_hoja_empresa_orden ON tipos_hoja (empresa_id, orden);

CREATE TABLE cargas (
  id_carga TEXT PRIMARY KEY,
  empresa_id INTEGER NOT NULL REFERENCES empresas(id),
  version TEXT NOT NULL,
  version_num INTEGER NOT NULL,
  fecha_carga TEXT NOT NULL,
  fecha_carga_bogota TEXT NOT NULL,
  archivo_nombre TEXT NOT NULL,
  archivo_hash TEXT NOT NULL,
  archivo_ruta TEXT NOT NULL,
  archivo_bytes INTEGER NOT NULL,
  usuario_cedula TEXT NOT NULL,
  usuario_nombre TEXT NOT NULL,
  usuario_correo TEXT NOT NULL,
  origen TEXT NOT NULL CHECK (origen IN ('web', 'inicial')),
  estado TEXT NOT NULL CHECK (estado IN ('vigente', 'reemplazada')),
  reemplaza_a TEXT REFERENCES cargas(id_carga),
  reemplazada_por TEXT REFERENCES cargas(id_carga),
  reemplazada_en TEXT,
  total_registros INTEGER NOT NULL DEFAULT 0,
  total_hojas_importadas INTEGER NOT NULL DEFAULT 0,
  total_hojas_omitidas INTEGER NOT NULL DEFAULT 0,
  resumen_json TEXT NOT NULL
);

CREATE UNIQUE INDEX ux_cargas_vigente_empresa_version
  ON cargas (empresa_id, version)
  WHERE estado = 'vigente';

CREATE INDEX ix_cargas_empresa_fecha
  ON cargas (empresa_id, fecha_carga DESC);

CREATE INDEX ix_cargas_empresa_version_num
  ON cargas (empresa_id, version_num DESC);

CREATE TABLE hojas_carga (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_carga TEXT NOT NULL REFERENCES cargas(id_carga) ON DELETE CASCADE,
  tipo_hoja_id INTEGER REFERENCES tipos_hoja(id),
  nombre_hoja TEXT NOT NULL,
  orden_excel INTEGER NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('importada', 'omitida')),
  motivo_omision TEXT CHECK (motivo_omision IS NULL OR motivo_omision IN ('OCULTA', 'NO_EF', 'SIN_ENCABEZADO')),
  fila_encabezado INTEGER,
  total_filas INTEGER NOT NULL DEFAULT 0,
  total_secciones INTEGER NOT NULL DEFAULT 0,
  total_notas INTEGER NOT NULL DEFAULT 0,
  advertencias_json TEXT,
  UNIQUE (id_carga, nombre_hoja)
);

CREATE INDEX ix_hojas_carga_carga ON hojas_carga (id_carga);
CREATE INDEX ix_hojas_carga_tipo ON hojas_carga (tipo_hoja_id);

CREATE TABLE estructura_registros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_carga TEXT NOT NULL REFERENCES cargas(id_carga) ON DELETE CASCADE,
  empresa_id INTEGER NOT NULL REFERENCES empresas(id),
  tipo_hoja_id INTEGER NOT NULL REFERENCES tipos_hoja(id),
  seccion TEXT,
  codigo_sucursal TEXT,
  sucursal TEXT,
  codigo_proyecto TEXT,
  proyecto TEXT,
  codigo_area TEXT,
  area_negocio TEXT,
  porcentaje_estructura REAL,
  codigo_centro_costos TEXT,
  nombre_centro_costos TEXT,
  regional TEXT,
  zonal TEXT,
  asegurador TEXT,
  observaciones TEXT,
  nota_fila TEXT,
  fila_excel INTEGER NOT NULL,
  texto_busqueda TEXT NOT NULL
);

CREATE INDEX ix_reg_carga ON estructura_registros (id_carga);
CREATE INDEX ix_reg_carga_tipo ON estructura_registros (id_carga, tipo_hoja_id);
CREATE INDEX ix_reg_empresa_tipo ON estructura_registros (empresa_id, tipo_hoja_id);
CREATE INDEX ix_reg_sucursal ON estructura_registros (codigo_sucursal);
CREATE INDEX ix_reg_proyecto ON estructura_registros (codigo_proyecto);
CREATE INDEX ix_reg_area ON estructura_registros (codigo_area);
CREATE INDEX ix_reg_centro ON estructura_registros (codigo_centro_costos);
CREATE INDEX ix_reg_regional ON estructura_registros (regional);
CREATE INDEX ix_reg_zonal ON estructura_registros (zonal);
CREATE INDEX ix_reg_asegurador ON estructura_registros (asegurador);
CREATE INDEX ix_reg_fila ON estructura_registros (id_carga, tipo_hoja_id, fila_excel);

CREATE TABLE notas_hoja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_carga TEXT NOT NULL REFERENCES cargas(id_carga) ON DELETE CASCADE,
  tipo_hoja_id INTEGER REFERENCES tipos_hoja(id),
  seccion TEXT,
  fila_excel INTEGER NOT NULL,
  texto TEXT NOT NULL
);

CREATE INDEX ix_notas_carga ON notas_hoja (id_carga);
CREATE INDEX ix_notas_tipo ON notas_hoja (tipo_hoja_id);

CREATE VIEW v_registros_vigentes AS
SELECT
  r.*,
  c.version,
  c.version_num,
  c.fecha_carga,
  th.nombre_hoja,
  th.etiqueta,
  th.slug AS hoja_slug
FROM estructura_registros r
JOIN cargas c ON c.id_carga = r.id_carga
JOIN tipos_hoja th ON th.id = r.tipo_hoja_id
WHERE c.estado = 'vigente';
