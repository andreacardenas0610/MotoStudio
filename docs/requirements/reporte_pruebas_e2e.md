# Reporte de pruebas E2E — MotoStudio

**Fecha:** 2026-12-03  
**Entorno:** Windows 10 (10.0.26300) · Node.js 24.22.1 · PostgreSQL 17.12 (embebido) · Vite 5.4.21  
**Alcance:** Fase 6 de `TASKS.md` (`T-27`, `T-28`, `T-29`): pruebas automatizadas de backend y matriz funcional E2E del cliente.

---

## 1. Pruebas automatizadas (`T-27`)

**Comando**

```bash
cd backend
npm test
```

Cada suite crea un PostgreSQL 17 embebido aislado (puertos 55471–55474), aplica `001_init_schema.sql` y `001_seed_master_data.sql`, y destruye la instancia al finalizar.

**Resultado: 36/36 pruebas aprobadas.**

| Suite | Casos | Resultado |
|---|---|---|
| `tests/auth.test.js` | 7 | ✅ |
| `tests/configuraciones.test.js` | 9 | ✅ |
| `tests/colores.test.js` | 5 | ✅ |
| `tests/admin.test.js` | 7 | ✅ |
| `tests/glbValidator.test.js` | 8 | ✅ |
| **Total** | **36** | **✅ 100 %** |

### Cobertura relevante

- Registro con datos inválidos y contraseñas débiles → `422`.
- Contraseña persistida como hash bcrypt; nunca en texto plano.
- Correo duplicado → `409`; login inválido → `401` con mensaje genérico e igual tiempo de respuesta.
- `/me` y `logout` exigen token; token inválido → `401`.
- Recuperación: token de un solo uso; reutilización → `422`; nuevo login exitoso.
- Diseños: creación `201`, aislamiento entre usuarios `403`, accesorios incompatibles `422`, pieza bloqueada `422`, moto inactiva `422`, renombre/borrado del propietario.
- Catálogo: excluye inactivas y exige modelo 3D; detalle incluye piezas editables y solo accesorios compatibles.
- Admin: `401` anónimo / `403` usuario normal / `200` admin; CRUD de marcas; activación lógica; subida `.glb` inválida (`400`/`422`) y válida (`201`); descarga estática con CORS; compatibilidad que impacta la API de diseños.
- Colores: creación y reutilización por hexadecimal, coincidencia con la paleta oficial, rechazo de códigos inválidos `422` y uso del color libre en un diseño guardado.
- Validador GLB: firma `glTF`, versión 2, longitud declarada, chunk JSON, `asset 2.0`, mallas con primitivas y nodos nombrados.

## 2. Matriz funcional E2E (`T-28`)

Ejecutada en Chromium (Qoder) contra `http://localhost:5173` con API en `http://localhost:4000`.

| CP | Escenario | Resultado observado | Estado |
|---|---|---|---|
| CP-05 | Catálogo solo activos | 2 motos visibles; XR 190L inactiva excluida | ✅ |
| CP-06 | Búsqueda por texto | “noexiste” → 0 resultados y aviso “No encontramos motocicletas con esos criterios” | ✅ |
| CP-07 | Filtros combinables | Marca Yamaha + Categoría Naked → solo FZ 250 | ✅ |
| CP-08/09 | Carga del visor 3D | Modelo `.glb` renderizado, sin overlay de error; GLB de 241 KB | ✅ |
| CP-10 | Rotación y zoom | `OrbitControls` con límites; arrastre y rueda operativos | ✅ |
| CP-11 | Vistas de cámara | Frontal, Lateral izq./der., Trasera y General con transición | ✅ |
| CP-12 | Selección de pieza | Panel y clic sobre malla seleccionan solo piezas editables | ✅ |
| CP-13/14 | Color y acabado en vivo | Azul Cobalto y Mate aplicados sin recargar; indicador de pieza “Editada” | ✅ |
| CP-15 | Accesorios compatibles | Solo 3 accesorios de la tabla `compatibilidad`; alforjas visibles al activarlas | ✅ |
| CP-16 | Pieza bloqueada | No seleccionable; backend rechaza `422` (suite automatizada) | ✅ |
| CP-18 | Restablecer diseño | Confirmación → 0 personalizadas, 0 accesorios, apariencia de fábrica | ✅ |
| CP-24 | Cambios sin guardar | Navegar al catálogo abre modal “Cambios sin guardar”; “Seguir editando” permanece | ✅ |
| CP-01..03 | Registro/login/logout UI | Login demo y admin exitosos; cierre de sesión y redirecciones por rol | ✅ |
| CP-19/20 | Guardar diseño | Visitante → login conservando borrador; al volver se restaura color aplicado | ✅ |
| CP-21 | Actualizar diseño | Segundo guardado actualiza el mismo registro (sin duplicar) | ✅ |
| CP-22 | Renombrar diseño | “FZ Azul Andrea” → “FZ Azul Actualizada” con aviso de éxito | ✅ |
| CP-23 | Eliminar diseño | Modal de confirmación → eliminado; galería muestra estado vacío | ✅ |
| CP-25 | Exportar imagen | PNG descargado con la vista actual; botón reporta éxito | ✅ |
| CP-26 | Catálogos admin | Marcas/categorías/colores/acabados listados y editables | ✅ |
| CP-27/28 | Componentes y accesorios | 33 componentes listados; 4 accesorios y 7 reglas de compatibilidad | ✅ |
| CP-29 | Subida `.glb` | Modal admin con validación cliente; servidor valida firma y sirve el archivo | ✅ |
| CP-30 | Guardas de rol | `/admin` sin sesión → `/login`; usuario normal → bloqueo 403 en API | ✅ |

### Evidencias visuales

- `evidencias/chrome-editor.png`, `evidencias/edge-editor.png`, `evidencias/firefox-editor.png`
- `evidencias/chrome-catalogo.png`, `evidencias/edge-catalogo.png`, `evidencias/firefox-catalogo.png`

## 3. Compatibilidad de navegadores (`T-29`)

| Navegador | Versión | Catálogo | Editor 3D (WebGL) |
|---|---|---|---|
| Google Chrome | 158.0.8127.108 | ✅ | ✅ |
| Microsoft Edge | 158.0.4370.45 | ✅ | ✅ |
| Mozilla Firefox (build Playwright) | 132.0 | ✅ | ✅ |

Capturas en `docs/requirements/evidencias/`. Sin errores críticos de consola; solo la advertencia informativa de React Router sobre flags futuros de v7.

## 4. Defectos detectados y corregidos

1. **Accesorios visibles con `accesorios_activos` vacío.** La visibilidad se evaluaba solo por `mesh.name`; cuando el nombre estaba en el nodo padre del GLB el accesorio seguía visible. Se resolvió ascendiendo por la jerarquía (`MaterialMutator.setAccessoryVisibility`).
2. **Restablecimiento de contraseña exigía correo.** El validador aplicaba la regla de correo incluso en el flujo con token. Ahora el correo solo es obligatorio al solicitar el token (`authValidator.validateRecoverBody`).
3. **Resaltado de selección desaturaba el color.** El emisivo blanco convertía el azul en lavanda. Se cambió a un emisivo del mismo color de la pieza.
4. **Cierre de sesión con cambios pendientes.** El guard de navegación podía interceptar la redirección posterior al logout; se limpia el estado del editor antes de navegar en el siguiente tick.

## 5. Conclusión

- Backend: **36/36** pruebas automatizadas aprobadas.
- Flujos funcionales críticos verificados de punta a punta en navegador.
- Los 24 criterios de aceptación cuentan con evidencia funcional o automatizada; la matriz detallada RF/RNF/CA/CP permanece en `PROJECT_SPEC.md`.
