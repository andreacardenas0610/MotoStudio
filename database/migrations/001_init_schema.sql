-- ============================================================================
-- MotoStudio · Migración inicial del modelo relacional (13 tablas)
-- PostgreSQL 13+
-- Ejecutar: psql "$DATABASE_URL" -f database/migrations/001_init_schema.sql
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Bloque de usuarios y permisos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rol (
  id       SERIAL PRIMARY KEY,
  nombre   VARCHAR(30) NOT NULL UNIQUE
             CHECK (nombre IN ('Visitante', 'Usuario', 'Admin'))
);

CREATE TABLE IF NOT EXISTS usuario (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre             VARCHAR(120) NOT NULL,
  correo             VARCHAR(160) NOT NULL UNIQUE,
  contrasena_hash    TEXT NOT NULL,
  rol_id             INTEGER NOT NULL REFERENCES rol(id) ON DELETE RESTRICT,
  token_recuperacion TEXT,
  expiracion_token   TIMESTAMPTZ,
  creado_en          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuario_correo ON usuario (LOWER(correo));

-- ---------------------------------------------------------------------------
-- 2. Bloque de catálogo y modelos 3D
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marca (
  id     SERIAL PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS categoria (
  id     SERIAL PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS vehiculo (
  id             SERIAL PRIMARY KEY,
  marca_id       INTEGER NOT NULL REFERENCES marca(id) ON DELETE RESTRICT,
  categoria_id   INTEGER NOT NULL REFERENCES categoria(id) ON DELETE RESTRICT,
  modelo         VARCHAR(120) NOT NULL,
  anio           INTEGER NOT NULL CHECK (anio BETWEEN 1900 AND 2100),
  descripcion    TEXT,
  imagen_portada VARCHAR(255),
  estado         VARCHAR(10) NOT NULL DEFAULT 'activo'
                   CHECK (estado IN ('activo', 'inactivo')),
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehiculo_estado ON vehiculo (estado);
CREATE INDEX IF NOT EXISTS idx_vehiculo_marca ON vehiculo (marca_id);
CREATE INDEX IF NOT EXISTS idx_vehiculo_categoria ON vehiculo (categoria_id);

CREATE TABLE IF NOT EXISTS modelo_3d (
  id             SERIAL PRIMARY KEY,
  vehiculo_id    INTEGER NOT NULL UNIQUE REFERENCES vehiculo(id) ON DELETE CASCADE,
  ruta_archivo   VARCHAR(255) NOT NULL,
  formato        VARCHAR(10) NOT NULL DEFAULT 'glb' CHECK (formato IN ('glb')),
  tamano_bytes   BIGINT NOT NULL DEFAULT 0 CHECK (tamano_bytes >= 0),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 3. Bloque de personalización y compatibilidad
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS color (
  id         SERIAL PRIMARY KEY,
  nombre     VARCHAR(60) NOT NULL UNIQUE,
  codigo_hex VARCHAR(7) NOT NULL CHECK (codigo_hex ~ '^#[0-9A-Fa-f]{6}$'),
  activo     BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS acabado (
  id         SERIAL PRIMARY KEY,
  nombre     VARCHAR(40) NOT NULL UNIQUE,
  roughness  NUMERIC(4,3) NOT NULL CHECK (roughness BETWEEN 0 AND 1),
  metalness  NUMERIC(4,3) NOT NULL CHECK (metalness BETWEEN 0 AND 1),
  clearcoat  NUMERIC(4,3) NOT NULL DEFAULT 0 CHECK (clearcoat BETWEEN 0 AND 1)
);

CREATE TABLE IF NOT EXISTS componente (
  id               SERIAL PRIMARY KEY,
  vehiculo_id      INTEGER NOT NULL REFERENCES vehiculo(id) ON DELETE CASCADE,
  nombre_malla     VARCHAR(100) NOT NULL,
  etiqueta_visible VARCHAR(100) NOT NULL,
  editable         BOOLEAN NOT NULL DEFAULT TRUE,
  color_base_hex   VARCHAR(7) NOT NULL CHECK (color_base_hex ~ '^#[0-9A-Fa-f]{6}$'),
  acabado_base_id  INTEGER NOT NULL REFERENCES acabado(id) ON DELETE RESTRICT,
  CONSTRAINT uq_componente_malla UNIQUE (vehiculo_id, nombre_malla)
);

CREATE INDEX IF NOT EXISTS idx_componente_vehiculo ON componente (vehiculo_id);

CREATE TABLE IF NOT EXISTS accesorio (
  id              SERIAL PRIMARY KEY,
  nombre          VARCHAR(100) NOT NULL UNIQUE,
  tipo            VARCHAR(50) NOT NULL,
  descripcion     TEXT,
  nombre_malla_3d VARCHAR(100) NOT NULL,
  activo          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS compatibilidad (
  id           SERIAL PRIMARY KEY,
  vehiculo_id  INTEGER NOT NULL REFERENCES vehiculo(id) ON DELETE CASCADE,
  accesorio_id INTEGER NOT NULL REFERENCES accesorio(id) ON DELETE CASCADE,
  CONSTRAINT uq_compatibilidad UNIQUE (vehiculo_id, accesorio_id)
);

CREATE INDEX IF NOT EXISTS idx_compatibilidad_vehiculo ON compatibilidad (vehiculo_id);

-- ---------------------------------------------------------------------------
-- 4. Bloque de configuraciones guardadas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS configuracion (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id         UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  vehiculo_id        INTEGER NOT NULL REFERENCES vehiculo(id) ON DELETE RESTRICT,
  nombre_diseno      VARCHAR(120) NOT NULL,
  accesorios_activos JSONB NOT NULL DEFAULT '[]'::jsonb
                       CHECK (jsonb_typeof(accesorios_activos) = 'array'),
  creado_en          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_configuracion_usuario ON configuracion (usuario_id);
CREATE INDEX IF NOT EXISTS idx_configuracion_vehiculo ON configuracion (vehiculo_id);

CREATE TABLE IF NOT EXISTS detalle_configuracion (
  id               SERIAL PRIMARY KEY,
  configuracion_id UUID NOT NULL REFERENCES configuracion(id) ON DELETE CASCADE,
  componente_id    INTEGER NOT NULL REFERENCES componente(id) ON DELETE RESTRICT,
  color_id         INTEGER NOT NULL REFERENCES color(id) ON DELETE RESTRICT,
  acabado_id       INTEGER NOT NULL REFERENCES acabado(id) ON DELETE RESTRICT,
  CONSTRAINT uq_detalle_componente UNIQUE (configuracion_id, componente_id)
);

CREATE INDEX IF NOT EXISTS idx_detalle_configuracion ON detalle_configuracion (configuracion_id);

COMMIT;
