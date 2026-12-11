# Auditoría RNF — MotoStudio

**Fecha:** 2026-12-03  
**Entorno de medición:** Windows 10 (10.0.26300) · Node.js 24.22.1 · PostgreSQL 17.12 embebido · Vite 5.4.21 · Backend en `localhost:4000` · Build de producción servido con `vite preview`.

---

## 1. RNF-01 — Rendimiento (`CP-32`)

| Métrica | Medición | Umbral | Estado |
|---|---|---|---|
| Carga de la página principal (build producción) | FCP **336 ms** · DOMContentLoaded **262 ms** | ≤ 3 s | ✅ |
| Recursos transferidos en inicio | **≈ 340 KB** (JS 338 KB gzip + CSS 7.5 KB gzip) | — | ✅ |
| `GET /api/vehiculos` en caliente | **6,8 ms** | — | ✅ |
| `GET /api/vehiculos/1` (detalle completo) | **352,7 ms** en primera consulta | — | ✅ |
| Descarga del GLB (241 KB) | **5,2 ms** en local | — | ✅ |
| GLB en el editor (entorno dev con Vite) | Recurso finalizado a **≈ 2,1 s** desde la navegación | ≤ 8 s | ✅ |
| Cambios de color/acabado | Mutación de materiales en el mismo frame (< 16 ms de trabajo React/Three) | Sin recarga | ✅ |

**Metodología:** `performance.getEntriesByType('navigation')` y `resource` en Chromium; `curl -w %{time_total}` para la API y el archivo `.glb`. El editor se midió sobre el servidor de desarrollo porque el preview de producción apunta a otro origen CORS; el modelo y la escena son idénticos.

**Tamaño del bundle:** `index.js` 1.212,80 kB (338,41 kB gzip) y CSS 32,55 kB (7,49 kB gzip). El tamaño se explica por Three.js + drei. Mejora futura: carga diferida de `editor3d` con `React.lazy` para reducir el bundle inicial.

## 2. RNF-02 — Seguridad y privacidad

| Control | Implementación | Verificación |
|---|---|---|
| Hash de contraseñas | bcrypt, 10 rondas | Test consulta `contrasena_hash` con prefijo `$2a$` y sin texto plano |
| Autenticación | JWT `{sub, rol}` firmado, expiración 8 h | `/me`, `logout`, admin exigen token |
| Autorización por rol | `authMiddleware` + `requireRole('Admin')` | `401` anónimo, `403` usuario normal, `200` admin |
| Aislamiento de diseños | Comparación `usuarioId` en servicio | Listar/leer/editar/eliminar ajeno → `403` |
| Compatibilidad | Validación contra `compatibilidad` y accesorios activos | Accesorio incompatible → `422` |
| Subida de archivos | Extensión `.glb`, límite `MAX_GLB_MB`, cabecera `glTF`, chunk JSON, mallas/nodos | `.txt` → `400`; buffer corrupto → `422`; válido → `201` |
| Integridad referencial | 13 tablas, FK, `UNIQUE`, `CHECK`, `ON DELETE RESTRICT` en `configuracion.vehiculo_id` | Migración ejecutada limpia; diseños históricos protegidos |
| Errores | Estructura uniforme; 5xx sin trazas internas | Revisión de `errorHandler` |
| Secretos | `.env` ignorados por Git; `.env.example` sin secretos reales | `.gitignore` |
| CORS | Orígenes explícitos desde `FRONTEND_URL` | CORS validado en descarga de `/storage` |

## 3. RNF-03 — Usabilidad y accesibilidad

- **Responsive:** probado a 632 px (layout apilado del editor y admin horizontal), 1280 px (tres columnas del editor, sidebar admin) y diseño fluido para 375/768/1440 px mediante `clamp` y media queries.
- **Teclado:** primer `Tab` enfoca el enlace “Saltar al contenido”; `:focus-visible` visible en enlaces, botones, campos y tarjetas. Modales cierran con `Escape` y el foco inicial va al campo o botón principal.
- **Semántica:** `header/main/footer`, `nav` con `aria-label`, `role="dialog"` + `aria-modal`, `role="switch"` + `aria-checked`, `aria-pressed` en swatches/acabados/tabs, `aria-live` en avisos y estado de carga.
- **Contraste:** texto principal `#e8eef6` sobre `#070b10`; estados con badges y texto, no solo color.
- **Imágenes:** SVG con `alt` descriptivo o `alt=""` cuando son decorativas.

## 4. RNF-04 — Mantenibilidad y manejo de errores

- Arquitectura en 4 capas: presentación, estado, motor 3D y backend/persistencia; el motor 3D no conoce HTTP ni SQL.
- Backend por módulos `routes → middlewares → validators → controllers → services → models`, con transacciones para guardar diseños.
- Fallo de `.glb`: se muestra `ViewerErrorOverlay` con botón **Reintentar carga** y modelo procedural de respaldo; nunca pantalla en blanco.
- Catálogo vacío/sin coincidencias: mensaje y acción para limpiar filtros.
- Cambios sin guardar: modal interno + `beforeunload`.
- Eliminación de diseños: confirmación modal obligatoria.

## 5. RNF-05 — Compatibilidad y calidad visual (`CP-33`)

| Navegador | Versión | Catálogo | Editor 3D |
|---|---|---|---|
| Google Chrome | 158.0.8127.108 | ✅ | ✅ |
| Microsoft Edge | 158.0.4370.45 | ✅ | ✅ |
| Mozilla Firefox | 132.0 (build Playwright v1466) | ✅ | ✅ |

**Evidencias:** `docs/requirements/evidencias/{chrome,edge,firefox}-{catalogo,editor}.png`.

La fidelidad PBR se comprobó con tres acabados (Mate 0.85/0.05, Brillante 0.15/0.15, Metálico 0.32/0.85) y la paleta oficial de 8 colores. El resaltado de selección conserva el color original de la pieza.

## 6. Observaciones y límites

- Las mediciones son locales; en red real los tiempos dependen del hosting y del dispositivo. Los umbrales dejan margen amplio.
- Las capturas se realizaron en modo headless con WebGL por software; en GPU dedicada el rendimiento del visor será mayor.
- El bundle único supera los 500 kB (aviso de Vite). No afecta funcionalidad; se recomienda dividir el editor 3D en un chunk diferido en una siguiente iteración.
- La verificación visual se realizó con capturas estáticas; la interacción 3D (clic, rotación, zoom, cambios de material) se validó en Chromium/Qoder y en las suites E2E documentadas.
