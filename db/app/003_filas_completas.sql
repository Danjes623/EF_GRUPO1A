CREATE TABLE filas_excel (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_carga TEXT NOT NULL REFERENCES cargas(id_carga) ON DELETE CASCADE,
  tipo_hoja_id INTEGER NOT NULL REFERENCES tipos_hoja(id),
  fila_excel INTEGER NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('VACIA', 'SECCION', 'ENCABEZADO_REPETIDO', 'DATO', 'NOTA')),
  seccion TEXT,
  valores_json TEXT NOT NULL,
  UNIQUE (id_carga, tipo_hoja_id, fila_excel)
);

CREATE INDEX ix_filas_excel_carga ON filas_excel (id_carga, tipo_hoja_id, fila_excel);
