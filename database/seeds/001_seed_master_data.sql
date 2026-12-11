-- ============================================================================
-- MotoStudio · Seeds de datos maestros
-- Ejecutar después de 001_init_schema.sql:
--   psql "$DATABASE_URL" -f database/seeds/001_seed_master_data.sql
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------
INSERT INTO rol (id, nombre) VALUES
  (1, 'Visitante'),
  (2, 'Usuario'),
  (3, 'Admin')
ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre;

SELECT setval(pg_get_serial_sequence('rol', 'id'), (SELECT MAX(id) FROM rol));

-- ---------------------------------------------------------------------------
-- Usuarios iniciales
--   admin@motostudio.com / Admin123*
--   demo@motostudio.com  / Demo123*
-- Las contraseñas se almacenan únicamente como hash bcrypt.
-- ---------------------------------------------------------------------------
INSERT INTO usuario (id, nombre, correo, contrasena_hash, rol_id) VALUES
  (
    '00000000-0000-4000-8000-000000000001',
    'Administrador MotoStudio',
    'admin@motostudio.com',
    '$2a$10$iV7g9Z11xG5wZpZx6BsNDe6zO9VQhLxRWbVoDgv71gp5/meoRTWhu',
    3
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'Usuario Demo',
    'demo@motostudio.com',
    '$2a$10$ApKSJVXw16qmE26NtormMupq5mQqDDkab41iPw9R37DWtyRmqY8Oi',
    2
  )
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- Marcas y categorías
-- ---------------------------------------------------------------------------
INSERT INTO marca (id, nombre, activo) VALUES
  (1, 'Yamaha', TRUE),
  (2, 'Honda', TRUE),
  (3, 'Bajaj', TRUE),
  (4, 'Suzuki', TRUE),
  (5, 'KTM', TRUE),
  (6, 'Kawasaki', TRUE),
  (7, 'Ducati', TRUE),
  (8, 'BMW', TRUE),
  (9, 'Royal Enfield', TRUE)
ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, activo = EXCLUDED.activo;

INSERT INTO categoria (id, nombre, activo) VALUES
  (1, 'Deportiva', TRUE),
  (2, 'Naked', TRUE),
  (3, 'Turismo', TRUE),
  (4, 'Adventure', TRUE),
  (5, 'Cruiser', TRUE),
  (6, 'Enduro', TRUE)
ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, activo = EXCLUDED.activo;

SELECT setval(pg_get_serial_sequence('marca', 'id'), (SELECT MAX(id) FROM marca));
SELECT setval(pg_get_serial_sequence('categoria', 'id'), (SELECT MAX(id) FROM categoria));

-- ---------------------------------------------------------------------------
-- Paleta de colores
-- ---------------------------------------------------------------------------
INSERT INTO color (id, nombre, codigo_hex, activo) VALUES
  (1, 'Negro Medianoche', '#111111', TRUE),
  (2, 'Blanco Perla', '#F5F5F5', TRUE),
  (3, 'Rojo Racing', '#D7263D', TRUE),
  (4, 'Azul Cobalto', '#1B4DB1', TRUE),
  (5, 'Verde Militar', '#4B5D3A', TRUE),
  (6, 'Naranja Fuego', '#FF6B1A', TRUE),
  (7, 'Gris Titanio', '#8A8F98', TRUE),
  (8, 'Amarillo Solar', '#F2C14E', TRUE),
  (9, 'Verde Racing', '#2EA44F', TRUE)
ON CONFLICT (id) DO UPDATE
  SET nombre = EXCLUDED.nombre, codigo_hex = EXCLUDED.codigo_hex, activo = EXCLUDED.activo;

SELECT setval(pg_get_serial_sequence('color', 'id'), (SELECT MAX(id) FROM color));

-- ---------------------------------------------------------------------------
-- Acabados PBR
-- ---------------------------------------------------------------------------
INSERT INTO acabado (id, nombre, roughness, metalness, clearcoat) VALUES
  (1, 'Mate', 0.850, 0.050, 0.000),
  (2, 'Brillante', 0.150, 0.150, 0.900),
  (3, 'Metálico', 0.320, 0.850, 0.450)
ON CONFLICT (id) DO UPDATE
  SET nombre = EXCLUDED.nombre,
      roughness = EXCLUDED.roughness,
      metalness = EXCLUDED.metalness,
      clearcoat = EXCLUDED.clearcoat;

SELECT setval(pg_get_serial_sequence('acabado', 'id'), (SELECT MAX(id) FROM acabado));

-- ---------------------------------------------------------------------------
-- Vehículos
-- ---------------------------------------------------------------------------
INSERT INTO vehiculo (id, marca_id, categoria_id, modelo, anio, descripcion, imagen_portada, estado) VALUES
  (
    1, 1, 2, 'FZ 250', 2025,
    'Naked urbana de 250 cc con diseño agresivo, iluminación LED y postura de conducción ágil. Ideal para personalizar tanque, carenado y guardabarros.',
    '/assets/motos/fz250.png', 'activo'
  ),
  (
    2, 3, 3, 'Dominar 400', 2024,
    'Turismo deportivo de 373 cc con excelente torque y presencia en carretera. Perfecta para combinar accesorios de viaje.',
    '/assets/motos/dominar.png', 'activo'
  ),
  (
    3, 2, 6, 'XR 190L', 2023,
    'Enduro ligera de 184 cc pensada para caminos mixtos. Se mantiene inactiva para demostrar la desactivación lógica del catálogo.',
    '/assets/motos/xr190.svg', 'inactivo'
  ),
  (
    4, 5, 2, '390 Duke', 2024,
    'Naked de 373 cc con chasis tubular y carácter juguetón. Depósito y carenado personalizables en el editor 3D.',
    '/assets/motos/duke.png', 'activo'
  ),
  (
    5, 6, 1, 'Ninja 400', 2024,
    'Deportiva de 399 cc con carenado completo, postura sport y motor bicilíndrico de altas revoluciones.',
    '/assets/motos/ninja.png', 'activo'
  ),
  (
    6, 7, 2, 'Monster 797', 2023,
    'Naked italiana de 803 cc con motor bicilíndrico, chasis ágil y diseño minimalista de inspiración cafetera.',
    '/assets/motos/monster.png', 'activo'
  ),
  (
    7, 8, 4, 'R 1250 GS', 2024,
    'Adventure de gran cilindrada con parabrisas alto, manoplas y suspensiones de largo recorrido para cualquier ruta.',
    '/assets/motos/gs1250.png', 'activo'
  ),
  (
    8, 9, 5, 'Classic 350', 2024,
    'Cruiser de estilo clásico con asiento bajo, manillar elevado y detalles cromados. Personaliza depósito y guardabarros.',
    '/assets/motos/classic350.png', 'activo'
  ),
  (
    9, 2, 1, 'CBR 500R', 2024,
    'Deportiva de 471 cc con carenado aerodinámico y motor suave, perfecta para iniciarse en el mundo sport.',
    '/assets/motos/cbr500r.png', 'activo'
  ),
  (
    10, 4, 4, 'V-Strom 250', 2023,
    'Adventure de 248 cc con postura erguida, protección frontal y capacidad para equipaje de viaje.',
    '/assets/motos/vstrom.png', 'activo'
  )
ON CONFLICT (id) DO UPDATE
  SET marca_id = EXCLUDED.marca_id,
      categoria_id = EXCLUDED.categoria_id,
      modelo = EXCLUDED.modelo,
      anio = EXCLUDED.anio,
      descripcion = EXCLUDED.descripcion,
      imagen_portada = EXCLUDED.imagen_portada,
      estado = EXCLUDED.estado;

SELECT setval(pg_get_serial_sequence('vehiculo', 'id'), (SELECT MAX(id) FROM vehiculo));

-- ---------------------------------------------------------------------------
-- Modelos 3D de muestra (generados con npm run models:generate)
-- ---------------------------------------------------------------------------
INSERT INTO modelo_3d (id, vehiculo_id, ruta_archivo, formato, tamano_bytes) VALUES
  (1, 1, 'models/motostudio_naked.glb', 'glb', 9894804),
  (2, 2, 'models/motostudio_turismo.glb', 'glb', 9983324),
  (3, 4, 'models/motostudio_naked.glb', 'glb', 9894804),
  (4, 5, 'models/motostudio_sport.glb', 'glb', 13488620),
  (5, 6, 'models/motostudio_naked.glb', 'glb', 9894804),
  (6, 7, 'models/motostudio_adventure.glb', 'glb', 13982920),
  (7, 8, 'models/motostudio_cruiser.glb', 'glb', 5624572),
  (8, 9, 'models/motostudio_sport.glb', 'glb', 13488620),
  (9, 10, 'models/motostudio_adventure.glb', 'glb', 13982920)
ON CONFLICT (vehiculo_id) DO UPDATE
  SET ruta_archivo = EXCLUDED.ruta_archivo,
      formato = EXCLUDED.formato,
      tamano_bytes = EXCLUDED.tamano_bytes,
      actualizado_en = NOW();

SELECT setval(pg_get_serial_sequence('modelo_3d', 'id'), (SELECT MAX(id) FROM modelo_3d));

-- ---------------------------------------------------------------------------
-- Componentes editables y bloqueados por vehículo
-- ---------------------------------------------------------------------------
INSERT INTO componente
  (id, vehiculo_id, nombre_malla, etiqueta_visible, editable, color_base_hex, acabado_base_id)
VALUES
  -- FZ 250 (vehículo 1)
  (1, 1, 'tanque', 'Tanque de combustible', TRUE, '#D7263D', 2),
  (2, 1, 'carenado', 'Carenado frontal', TRUE, '#D7263D', 2),
  (3, 1, 'guardabarro_delantero', 'Guardabarro delantero', TRUE, '#111111', 1),
  (4, 1, 'guardabarro_trasero', 'Guardabarro trasero', TRUE, '#111111', 1),
  (5, 1, 'asiento', 'Asiento', TRUE, '#111111', 1),
  (6, 1, 'llanta_delantera', 'Llanta delantera', TRUE, '#111111', 1),
  (7, 1, 'llanta_trasera', 'Llanta trasera', TRUE, '#111111', 1),
  (8, 1, 'motor', 'Motor', TRUE, '#8A8F98', 3),
  (9, 1, 'manubrio', 'Manubrio', TRUE, '#111111', 1),
  (10, 1, 'escape', 'Escape original', TRUE, '#8A8F98', 3),
  (11, 1, 'horquilla', 'Horquilla', TRUE, '#8A8F98', 3),
  -- Dominar 400 (vehículo 2)
  (12, 2, 'tanque', 'Tanque de combustible', TRUE, '#1B4DB1', 2),
  (13, 2, 'carenado', 'Carenado frontal', TRUE, '#1B4DB1', 2),
  (14, 2, 'guardabarro_delantero', 'Guardabarro delantero', TRUE, '#111111', 1),
  (15, 2, 'guardabarro_trasero', 'Guardabarro trasero', TRUE, '#111111', 1),
  (16, 2, 'asiento', 'Asiento', TRUE, '#111111', 1),
  (17, 2, 'llanta_delantera', 'Llanta delantera', TRUE, '#111111', 1),
  (18, 2, 'llanta_trasera', 'Llanta trasera', TRUE, '#111111', 1),
  (19, 2, 'motor', 'Motor', TRUE, '#8A8F98', 3),
  (20, 2, 'manubrio', 'Manubrio', TRUE, '#111111', 1),
  (21, 2, 'escape', 'Escape original', TRUE, '#8A8F98', 3),
  (22, 2, 'horquilla', 'Horquilla', TRUE, '#8A8F98', 3),
  -- XR 190L (vehículo 3, inactivo)
  (23, 3, 'tanque', 'Tanque de combustible', TRUE, '#D7263D', 2),
  (24, 3, 'carenado', 'Carenado frontal', TRUE, '#D7263D', 2),
  (25, 3, 'guardabarro_delantero', 'Guardabarro delantero', TRUE, '#111111', 1),
  (26, 3, 'guardabarro_trasero', 'Guardabarro trasero', TRUE, '#111111', 1),
  (27, 3, 'asiento', 'Asiento', TRUE, '#111111', 1),
  (28, 3, 'llanta_delantera', 'Llanta delantera', TRUE, '#111111', 1),
  (29, 3, 'llanta_trasera', 'Llanta trasera', TRUE, '#111111', 1),
  (30, 3, 'motor', 'Motor', TRUE, '#8A8F98', 3),
  (31, 3, 'manubrio', 'Manubrio', TRUE, '#111111', 1),
  (32, 3, 'escape', 'Escape original', TRUE, '#8A8F98', 3),
  (33, 3, 'horquilla', 'Horquilla', TRUE, '#8A8F98', 3)
ON CONFLICT (id) DO UPDATE
  SET vehiculo_id = EXCLUDED.vehiculo_id,
      nombre_malla = EXCLUDED.nombre_malla,
      etiqueta_visible = EXCLUDED.etiqueta_visible,
      editable = EXCLUDED.editable,
      color_base_hex = EXCLUDED.color_base_hex,
      acabado_base_id = EXCLUDED.acabado_base_id;

SELECT setval(pg_get_serial_sequence('componente', 'id'), (SELECT MAX(id) FROM componente));

-- Componentes de las motos agregadas en la ampliación del catálogo
WITH configuracion(vehiculo_id, pintura) AS (
  VALUES
    (4, '#FF6B1A'),
    (5, '#2EA44F'),
    (6, '#D7263D'),
    (7, '#F5F5F5'),
    (8, '#4B5D3A'),
    (9, '#D7263D'),
    (10, '#F2C14E')
)
INSERT INTO componente
  (vehiculo_id, nombre_malla, etiqueta_visible, editable, color_base_hex, acabado_base_id)
SELECT
  cfg.vehiculo_id,
  pieza.malla,
  pieza.etiqueta,
  pieza.editable,
  CASE WHEN pieza.pintada THEN cfg.pintura ELSE '#111111' END,
  CASE
    WHEN pieza.pintada THEN 2
    WHEN pieza.mecanica THEN 3
    ELSE 1
  END
FROM configuracion cfg
CROSS JOIN (VALUES
  ('tanque', 'Tanque de combustible', TRUE, TRUE, FALSE),
  ('carenado', 'Carenado frontal', TRUE, TRUE, FALSE),
  ('guardabarro_delantero', 'Guardabarro delantero', TRUE, FALSE, FALSE),
  ('guardabarro_trasero', 'Guardabarro trasero', TRUE, FALSE, FALSE),
  ('asiento', 'Asiento', TRUE, FALSE, FALSE),
  ('llanta_delantera', 'Llanta delantera', TRUE, FALSE, FALSE),
  ('llanta_trasera', 'Llanta trasera', TRUE, FALSE, FALSE),
  ('motor', 'Motor', TRUE, FALSE, TRUE),
  ('manubrio', 'Manubrio', TRUE, FALSE, FALSE),
  ('escape', 'Escape original', TRUE, FALSE, TRUE),
  ('horquilla', 'Horquilla', TRUE, FALSE, TRUE)
) AS pieza(malla, etiqueta, editable, pintada, mecanica)
ON CONFLICT (vehiculo_id, nombre_malla) DO UPDATE
  SET etiqueta_visible = EXCLUDED.etiqueta_visible,
      editable = EXCLUDED.editable,
      color_base_hex = EXCLUDED.color_base_hex,
      acabado_base_id = EXCLUDED.acabado_base_id;

SELECT setval(pg_get_serial_sequence('componente', 'id'), (SELECT MAX(id) FROM componente));

-- ---------------------------------------------------------------------------
-- Accesorios y compatibilidad
-- ---------------------------------------------------------------------------
INSERT INTO accesorio (id, nombre, tipo, descripcion, nombre_malla_3d, activo) VALUES
  (1, 'Alforjas de cuero', 'Alforjas', 'Par de alforjas laterales de cuero sintético para viajes cortos.', 'alforjas', TRUE),
  (2, 'Cúpula touring', 'Cúpula', 'Cúpula ahumada de perfil alto que reduce el viento en carretera.', 'cupula', TRUE),
  (3, 'Escape deportivo', 'Escape', 'Silenciador deportivo de acero con acabado oscuro y sonido profundo.', 'escape_deportivo', TRUE),
  (4, 'Defensas laterales', 'Defensas', 'Barras de protección cromadas para el motor y las piernas.', 'defensas', TRUE),
  (5, 'Baúl trasero', 'Baúl', 'Baúl rígido de 38 litros con cierre de llave y reflectores para viajes largos.', 'baul', TRUE),
  (6, 'Parrilla portaequipajes', 'Portaequipajes', 'Parrilla de acero para sujetar equipaje ligero sobre el colín.', 'portaequipajes', TRUE),
  (7, 'Parabrisas alto', 'Parabrisas', 'Parabrisas elevado con doble deflector para reducir el viento en autopista.', 'parabrisas_alto', TRUE),
  (8, 'Protector de cárter', 'Protector', 'Placa de aluminio que resguarda el motor y el cárter en caminos irregulares.', 'protector_carter', TRUE)
ON CONFLICT (id) DO UPDATE
  SET nombre = EXCLUDED.nombre,
      tipo = EXCLUDED.tipo,
      descripcion = EXCLUDED.descripcion,
      nombre_malla_3d = EXCLUDED.nombre_malla_3d,
      activo = EXCLUDED.activo;

SELECT setval(pg_get_serial_sequence('accesorio', 'id'), (SELECT MAX(id) FROM accesorio));

INSERT INTO compatibilidad (id, vehiculo_id, accesorio_id) VALUES
  (1, 1, 1),
  (2, 1, 2),
  (3, 1, 3),
  (4, 2, 1),
  (5, 2, 3),
  (6, 2, 4),
  (7, 3, 2),
  (8, 4, 1),
  (9, 4, 3),
  (10, 4, 4),
  (11, 5, 1),
  (12, 5, 2),
  (13, 5, 3),
  (14, 6, 1),
  (15, 6, 3),
  (16, 6, 4),
  (17, 7, 1),
  (18, 7, 2),
  (19, 7, 4),
  (20, 8, 1),
  (21, 8, 2),
  (22, 8, 4),
  (23, 9, 1),
  (24, 9, 2),
  (25, 9, 3),
  (26, 10, 2),
  (27, 10, 3),
  (28, 10, 4),
  -- Baúl trasero (accesorio 5)
  (29, 2, 5),
  (30, 7, 5),
  (31, 8, 5),
  (32, 10, 5),
  -- Parrilla portaequipajes (accesorio 6)
  (33, 1, 6),
  (34, 2, 6),
  (35, 3, 6),
  (36, 4, 6),
  (37, 5, 6),
  (38, 6, 6),
  (39, 7, 6),
  (40, 8, 6),
  (41, 9, 6),
  (42, 10, 6),
  -- Parabrisas alto (accesorio 7)
  (43, 1, 7),
  (44, 2, 7),
  (45, 4, 7),
  (46, 6, 7),
  (47, 7, 7),
  (48, 10, 7),
  -- Protector de cárter (accesorio 8)
  (49, 1, 8),
  (50, 2, 8),
  (51, 4, 8),
  (52, 6, 8),
  (53, 7, 8),
  (54, 10, 8)
ON CONFLICT DO NOTHING;

SELECT setval(pg_get_serial_sequence('compatibilidad', 'id'), (SELECT MAX(id) FROM compatibilidad));

COMMIT;
