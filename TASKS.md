# TASKS.md — MotoStudio
**Proyecto:** MotoStudio  
**Versión:** 2.0  
**Fecha:** 2026-12-03  
**Estado:** En ejecución  
**Responsables:**  
- **Backend, BD, Seguridad y Storage:** Michael Esteban Rubio Pareja  
- **Frontend, UI/UX, Visor 3D y Personalización:** Dayana Andrea Cárdenas Gómez  

> **Etapa SDD:** 4. Tareas  
> **Propósito:** Desglosar el plan técnico (`PLAN.md`) en unidades pequeñas, ordenadas, verificables, con entregables concretos, responsables asignados y trazabilidad directa a los requisitos (`RF`/`RNF`/`RN`/`CA`/`CP`).

---

## Fase 0: Preparación del Entorno y Base de Datos
- [x] **T-01:** Inicializar repositorio Git con ramas `main` y `develop`, `.gitignore` y plantillas `.env.example` (frontend/backend).  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** Ninguna  
  - **Trazabilidad:** `Constitución §6, §8`, `RNF-02`  
  - **Entregables:** `.gitignore`, `frontend/.env.example`, `backend/.env.example`, ramas `main` y `develop`.  
  - **Criterio de verificación:** Ramas creadas en el repositorio; archivos `.env` ignorados; plantillas documentadas sin secretos reales.

- [x] **T-02:** Crear la estructura exacta de directorios en `frontend/`, `backend/`, `database/` y `docs/`.  
  - **Responsable:** Michael Esteban Rubio Pareja y Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-01`  
  - **Trazabilidad:** `PROJECT_SPEC §9`, `Constitución §3`  
  - **Entregables:** Árbol completo de carpetas (`api`, `components`, `context`, `hooks`, `layouts`, `modules/*`, `pages`, `routes`, `utils`, `storage/*`, `src/*`, `migrations`, `seeds`, `diagrams`, `requirements`).  
  - **Criterio de verificación:** Estructura idéntica a `PROJECT_SPEC §9` creada y versionada en `develop`.

- [x] **T-03:** Configurar servidor base en Node.js (`config/`, middlewares globales de errores, CORS, parseo JSON y lectura de `.env`).  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-02`  
  - **Trazabilidad:** `RNF-02`, `RNF-04`, `PLAN §1, §3`  
  - **Entregables:** `backend/package.json`, `backend/src/server.js`, `backend/src/app.js`, `backend/src/config/env.js`, `backend/src/middlewares/errorHandler.js`.  
  - **Criterio de verificación:** Endpoint `GET /api/health` responde `200 OK` con `{ ok: true }` y errores no controlados retornan estructura JSON uniforme sin exponer trazas internas.

- [x] **T-04:** Implementar migraciones SQL en PostgreSQL para las 13 entidades (`rol`, `usuario`, `marca`, `categoria`, `vehiculo`, `modelo_3d`, `componente`, `color`, `acabado`, `accesorio`, `compatibilidad`, `configuracion`, `detalle_configuracion`).  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-03`  
  - **Trazabilidad:** `PROJECT_SPEC §11`, `PLAN §2`, `RNF-02 (RNF-11)`  
  - **Entregables:** `database/migrations/001_init_schema.sql` y módulo de conexión `backend/src/config/db.js`.  
  - **Criterio de verificación:** Migración ejecutada sin errores en PostgreSQL verificando llaves primarias, foráneas, `UNIQUE`, `CHECK` y `ON DELETE RESTRICT` en `configuracion.vehiculo_id`.

- [x] **T-05:** Crear scripts `seeds` con roles base (`Visitante`, `Usuario`, `Admin`), paleta inicial de colores, acabados PBR, marcas, categorías y 2 motocicletas de prueba.  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-04`  
  - **Trazabilidad:** `PROJECT_SPEC §9`, `PLAN §2`, `RN-02`  
  - **Entregables:** `database/seeds/001_seed_master_data.sql` (incluyendo un usuario Administrador inicial de pruebas con contraseña hasheada).  
  - **Criterio de verificación:** Ejecución limpia del seed poblando registros maestros listos para consumo del catálogo y pruebas de autenticación.

---

## Fase 1: Diseño Visual y Catálogo (`RF-05` a `RF-08`)
- [x] **T-06:** Implementar layouts base (`PublicLayout`, `AdminLayout`), barra de navegación, sistema de rutas en React y estilos responsive/accesibles.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-02`  
  - **Trazabilidad:** `RNF-03 (RNF-10, RNF-12)`, `PROJECT_SPEC §13`  
  - **Entregables:** `frontend/package.json`, `PublicLayout.jsx`, `AdminLayout.jsx`, `Navbar.jsx`, `AppRouter.jsx` y vista `InicioPage.jsx`.  
  - **Criterio de verificación:** Navegación funcional entre `Inicio`, `Catálogo`, `Editor` y `Auth` en viewports `375px`, `768px` y `1440px`, con foco visible al navegar por teclado (`Tab`).

- [x] **T-07:** Desarrollar endpoints `GET /api/vehiculos` (búsqueda por texto y filtros por marca/categoría filtrando `estado = 'activo'`) y `GET /api/vehiculos/:id` (con modelo 3D, componentes y accesorios compatibles).  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-05`  
  - **Trazabilidad:** `RF-05..08`, `RN-02`, `PLAN §3.2`  
  - **Entregables:** `vehiculoModel.js`, `vehiculoService.js`, `vehiculoController.js` y `vehiculoRoutes.js`.  
  - **Criterio de verificación:** Los vehículos con `estado = 'inactivo'` nunca aparecen en respuesta y `:id` devuelve la estructura completa de piezas, colores, acabados y accesorios compatibles.

- [x] **T-08:** Construir módulo `catalogo` en React con tarjetas de motocicletas, buscador, filtros combinables y mensaje informativo cuando no hay resultados.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-06`, `T-07`  
  - **Trazabilidad:** `RF-05..08`, `CA-01..03`, `CP-05..08`  
  - **Entregables:** `src/api/vehiculosApi.js`, `CatalogoPage.jsx`, `MotoCard.jsx`, `CatalogoFiltros.jsx`.  
  - **Criterio de verificación:** Filtrado dinámico operativo, aviso limpio ante búsqueda sin coincidencias y redirección al editor con el `id` de la moto seleccionada.

---

## Fase 2: Pipeline 3D y Visor (`RF-09` a `RF-11`)
- [x] **T-09:** Preparar modelos `.glb` de prueba con mallas nombradas (`nombre_malla`) y habilitar servicio de archivos estáticos desde `backend/storage/models/`.  
  - **Responsable:** Michael Esteban Rubio Pareja y Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-05`  
  - **Trazabilidad:** `RN-03`, `RN-04`, `RNF-05 (RNF-09)`  
  - **Entregables:** Archivos `.glb` optimizados en `backend/storage/models/` y ruta estática `/storage/models` configurada en el servidor con cabeceras CORS válidas.  
  - **Criterio de verificación:** Modelos `.glb` descargables vía HTTP y sub-mallas identificables coincidiendo exactamente con `componente.nombre_malla`.

- [x] **T-10:** Implementar escena base en `modules/editor3d` con Three.js (`SceneManager`, `ModelLoader`, `CameraRig`, iluminación de 3 puntos, `OrbitControls`, vistas predeterminadas y progreso de carga).  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-06`, `T-09`  
  - **Trazabilidad:** `RF-09..11`, `RNF-01`, `PLAN §4`, `CA-04..06`, `CP-09..11`  
  - **Entregables:** `SceneManager.js`, `ModelLoader.js`, `CameraRig.js`, `EditorCanvas.jsx`, `CameraPresetsBar.jsx`.  
  - **Criterio de verificación:** El modelo 3D renderiza centrado en `< 8s` en pruebas locales, permitiendo rotar 360°, hacer zoom y transicionar entre vistas (Frontal, Lateral Izquierda, Lateral Derecha, Trasera, General).

- [x] **T-11:** Implementar captura de errores al cargar modelos 3D inexistentes o corruptos con mensaje claro y botón de reintento sin romper la interfaz.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-10`  
  - **Trazabilidad:** `RNF-04 (RNF-06)`, `PROJECT_SPEC §18`, `PLAN §5.2`, `CA-22`  
  - **Entregables:** Manejo de callbacks `onError` en `ModelLoader.js` y componente `ViewerErrorOverlay.jsx`.  
  - **Criterio de verificación:** Ante una URL `.glb` inválida o caída de red, se muestra alerta amigable con botón "Reintentar carga" sin pantalla en blanco ni bloqueo de navegación.

---

## Fase 3: Motor de Personalización en Tiempo Real (`RF-12` a `RF-17`)
- [x] **T-12:** Crear estado global del configurador (`EditorContext` y hook `useEditor3D`) para gestionar vehículo activo, pieza seleccionada, color, acabado, accesorios y bandera `hasUnsavedChanges`.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-10`  
  - **Trazabilidad:** `PROJECT_SPEC §12`, `PLAN §1`  
  - **Entregables:** `src/context/EditorContext.jsx`, `src/hooks/useEditor3D.js`.  
  - **Criterio de verificación:** Cambios en los paneles laterales actualizan el estado central de forma predecible y activan `hasUnsavedChanges = true`.

- [x] **T-13:** Implementar selección interactiva de componentes habilitados (desde panel lateral o raycasting al hacer clic sobre el modelo 3D) bloqueando piezas con `editable = false`.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-12`  
  - **Trazabilidad:** `RF-12`, `RN-05`, `CA-07`, `CP-12`  
  - **Entregables:** Lógica de `THREE.Raycaster` en `MaterialMutator.js` y `ComponentSelectorPanel.jsx`.  
  - **Criterio de verificación:** Solo las piezas con `editable = true` responden a selección y resaltado visual; las deshabilitadas permanecen bloqueadas.

- [x] **T-14:** Conectar mutación en tiempo real de materiales Three.js (color hexadecimal + parámetros PBR de acabado mate/brillante/metálico) con rollback al último estado válido ante error.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-13`  
  - **Trazabilidad:** `RF-13`, `RF-14`, `RF-16`, `RNF-01 (RNF-07)`, `CA-08..11`, `CP-13..16`  
  - **Entregables:** `MaterialMutator.js` (mutación PBR + snapshot de rollback) y `ColorFinishPanel.jsx`.  
  - **Criterio de verificación:** Cambio instantáneo de color y brillo/rugosidad sin recargar la página; si falla el material o el hex es inválido, se conserva la última apariencia válida.

- [x] **T-15:** Implementar carga y acoplamiento/desacoplamiento de accesorios filtrados estrictamente por la tabla `compatibilidad` del vehículo activo.  
  - **Responsable:** Michael Esteban Rubio Pareja y Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-12`  
  - **Trazabilidad:** `RF-15`, `RN-08`, `CA-10`, `CA-21`, `CP-15`  
  - **Entregables:** `AccessoriesPanel.jsx` en frontend y validación cruzada de compatibilidad en `configuracionService.js` en backend.  
  - **Criterio de verificación:** En UI solo se listan accesorios compatibles con la moto activa y el backend rechaza (`422`) cualquier intento de guardar un accesorio incompatible.

- [x] **T-16:** Implementar acción "Restablecer diseño" para devolver materiales, colores y accesorios al estado original de fábrica sin recargar.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-14`, `T-15`  
  - **Trazabilidad:** `RF-17`, `RN-10`, `CA-12`, `CP-18`  
  - **Entregables:** Método `resetToOriginal()` en `ModelLoader.js` / `EditorContext.jsx` conectado al botón de restablecimiento en `EditorPage.jsx`.  
  - **Criterio de verificación:** Un clic en restablecer limpia modificaciones temporales, restaura el modelo base desde `originalMaterialsMap` y reinicia `hasUnsavedChanges = false`.

---

## Fase 4: Autenticación y Gestión de Diseños (`RF-01` a `RF-04`, `RF-18` a `RF-24`)
- [x] **T-17:** Desarrollar endpoints de registro, login, logout, perfil (`/me`) y recuperación de contraseña con validación de campos y hashing seguro de contraseñas (`bcrypt`).  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-04`  
  - **Trazabilidad:** `RF-01..04`, `RNF-02`, `PLAN §3.1`, `CP-01..04`  
  - **Entregables:** `authValidator.js`, `authService.js`, `authController.js`, `authRoutes.js` y `authMiddleware.js`.  
  - **Criterio de verificación:** Contraseñas almacenadas hasheadas en PostgreSQL; rechazo de correos duplicados y credenciales inválidas con códigos HTTP y mensajes claros.

- [x] **T-18:** Crear vistas del módulo `usuarios` (Login, Registro, Recuperación), `AuthContext` y guardas de rutas privadas (`ProtectedRoute.jsx`) en React.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-06`, `T-17`  
  - **Trazabilidad:** `RF-01..04`, `CA-13`  
  - **Entregables:** `AuthContext.jsx`, `authApi.js`, `LoginPage.jsx`, `RegisterPage.jsx`, `RecoverPasswordPage.jsx`, `ProtectedRoute.jsx`.  
  - **Criterio de verificación:** Visitantes pueden usar el editor libremente, pero al intentar guardar o entrar a `/mis-disenos` son redirigidos a `/login`.

- [x] **T-19:** Desarrollar API REST CRUD para `configuraciones` y `detalle_configuracion`, validando propiedad estricta (`usuario_id`) y compatibilidad de piezas/accesorios en transacciones SQL.  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-17`  
  - **Trazabilidad:** `RF-18..22`, `RNF-02 (RNF-08)`, `RN-11..13`, `PLAN §3.3`, `CP-19..23`  
  - **Entregables:** `configuracionValidator.js`, `configuracionModel.js`, `configuracionService.js`, `configuracionController.js`, `configuracionRoutes.js`.  
  - **Criterio de verificación:** Un usuario solo lista, edita o borra sus propios diseños; cualquier petición sobre UUID ajeno retorna `403 Forbidden`.

- [x] **T-20:** Construir módulo `configuraciones` ("Mis Diseños") en React para listar, abrir diseño en el editor 3D, renombrar y eliminar previa confirmación modal.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-16`, `T-18`, `T-19`  
  - **Trazabilidad:** `RF-19..22`, `CA-14..16`, `CP-19..23`  
  - **Entregables:** `configuracionesApi.js`, `MisDisenosPage.jsx`, `DisenoCard.jsx`, `ConfirmDeleteModal.jsx` e hidratación automática en `EditorPage.jsx`.  
  - **Criterio de verificación:** Al seleccionar un diseño guardado, el editor 3D carga la moto y aplica exactamente sus colores, acabados y accesorios almacenados.

- [x] **T-21:** Implementar advertencia de confirmación al intentar salir del editor, cerrar sesión o cambiar de motocicleta cuando `hasUnsavedChanges` esté activo.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-12`, `T-20`  
  - **Trazabilidad:** `RF-23`, `CA-17`, `CP-24`  
  - **Entregables:** Hook `useUnsavedChangesWarning.js` (manejo de `beforeunload` y bloqueo de navegación interna).  
  - **Criterio de verificación:** El usuario recibe aviso claro antes de descartar cambios no guardados.

- [x] **T-22:** Implementar captura y descarga local de imagen PNG/JPG del canvas 3D con la vista actual del diseño.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-10`  
  - **Trazabilidad:** `RF-24`, `CA-24`, `CP-25`  
  - **Entregables:** Función `exportCanvasImage(format)` en `SceneManager.js` y botón de descarga en barra de herramientas del editor.  
  - **Criterio de verificación:** Descarga inmediata de imagen nítida del visor 3D sin lienzo en negro ni cortes de buffer WebGL.

---

## Fase 5: Panel Administrativo (`RF-25` a `RF-28`)
- [x] **T-23:** Implementar middleware de autorización por rol `Admin` (`requireRole('Admin')`) en backend y protección de rutas administrativas (`AdminRoute.jsx`) en frontend.  
  - **Responsable:** Michael Esteban Rubio Pareja y Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-17`, `T-18`  
  - **Trazabilidad:** `RN-14`, `RNF-02`, `CP-30`  
  - **Entregables:** `roleMiddleware.js` en backend y `AdminRoute.jsx` en frontend.  
  - **Criterio de verificación:** Usuarios con rol `Usuario` o `Visitante` reciben bloqueo total (`403` / redirección) en rutas `/admin` tanto en UI como en API.

- [x] **T-24:** Desarrollar CRUD administrativo (API + UI) de marcas, categorías, vehículos (incluyendo activación/desactivación lógica), colores y acabados.  
  - **Responsable:** Michael Esteban Rubio Pareja (API) y Dayana Andrea Cárdenas Gómez (UI)  
  - **Depende de:** `T-23`  
  - **Trazabilidad:** `RF-25`, `RN-17`, `CA-19`, `CP-26`  
  - **Entregables:** Rutas/servicios `/api/admin/vehiculos` y `/api/admin/catalogos`; vistas `AdminVehiculosPage.jsx` y `AdminCatalogosPage.jsx`.  
  - **Criterio de verificación:** Desactivar una moto la oculta del catálogo público manteniendo intactos los diseños históricos de los usuarios.

- [x] **T-25:** Desarrollar gestión administrativa (API + UI) de componentes por vehículo, accesorios y matriz de compatibilidades.  
  - **Responsable:** Michael Esteban Rubio Pareja (API) y Dayana Andrea Cárdenas Gómez (UI)  
  - **Depende de:** `T-24`  
  - **Trazabilidad:** `RF-26`, `RF-27`, `CA-20`, `CA-21`, `CP-27..28`  
  - **Entregables:** Rutas/servicios `/api/admin/componentes` y `/api/admin/accesorios`; vistas `AdminComponentesPage.jsx` y `AdminAccesoriosPage.jsx`.  
  - **Criterio de verificación:** Los componentes habilitados/deshabilitados y accesorios compatibles configurados en admin se reflejan al instante en el editor.

- [x] **T-26:** Implementar subida y validación técnica de archivos `.glb` en el módulo `administracion` antes de almacenarlos en `storage/models/` y registrarlos en PostgreSQL.  
  - **Responsable:** Michael Esteban Rubio Pareja y Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-24`  
  - **Trazabilidad:** `RF-28`, `PROJECT_SPEC §18`, `PLAN §3.4, §5.1`, `CA-22`, `CP-29`  
  - **Entregables:** Middleware `uploadGlbMiddleware.js` (validación de extensión, cabecera binaria `glTF` y peso) y formulario de carga en `AdminVehiculosPage.jsx`.  
  - **Criterio de verificación:** Archivos con extensión inválida, peso excesivo o corruptos son rechazados con mensaje explicativo sin ensuciar el storage ni la BD.

---

## Fase 6: Pruebas, Validación y Cierre (`CA-01` a `CA-24`, `CP-01` a `CP-33`)
- [x] **T-27:** Escribir pruebas automatizadas en `backend/tests/` cubriendo autenticación, aislamiento de configuraciones por usuario, compatibilidad, validación `.glb` y permisos de administrador.  
  - **Responsable:** Michael Esteban Rubio Pareja  
  - **Depende de:** `T-26`  
  - **Trazabilidad:** `CP-01..04`, `CP-19..24`, `CP-29..31`  
  - **Entregables:** Suites de prueba en `backend/tests/auth.test.js`, `configuraciones.test.js`, `admin.test.js`.  
  - **Criterio de verificación:** Suite de pruebas ejecutada con reporte de resultados documentado y 100% de aserciones aprobadas.

- [x] **T-28:** Ejecutar matriz completa de pruebas funcionales E2E (`CP-05` a `CP-29`) verificando todos los 24 criterios de aceptación (`CA-01..24`).  
  - **Responsable:** Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-26`  
  - **Trazabilidad:** `PROJECT_SPEC §19, §20`  
  - **Entregables:** Documento `docs/requirements/reporte_pruebas_e2e.md` con evidencia de ejecución y corrección de defectos detectados.  
  - **Criterio de verificación:** Todos los casos funcionales (`CP-05..29`) marcados como aprobados.

- [x] **T-29:** Auditar tiempos de carga (`≤ 3s` inicio, `≤ 8s` modelo 3D), compatibilidad en Chrome/Firefox/Edge y navegabilidad por teclado.  
  - **Responsable:** Dayana Andrea Cárdenas Gómez y Michael Esteban Rubio Pareja  
  - **Depende de:** `T-28`  
  - **Trazabilidad:** `RNF-01`, `RNF-03`, `RNF-05`, `CP-32..33`  
  - **Entregables:** Registro de métricas de rendimiento y compatibilidad en `docs/requirements/auditoria_rnf.md`.  
  - **Criterio de verificación:** Métricas dentro de los umbrales establecidos y sin errores críticos en consola en los tres navegadores.

- [x] **T-30:** Actualizar `README.md`, completar diagramas en `docs/` (ER y arquitectura) y validar el checklist de Definition of Done.  
  - **Responsable:** Michael Esteban Rubio Pareja y Dayana Andrea Cárdenas Gómez  
  - **Depende de:** `T-27`, `T-28`, `T-29`  
  - **Trazabilidad:** `PROJECT_SPEC §24`, `Constitución §3`  
  - **Entregables:** `README.md` actualizado con guía de instalación/ejecución, `docs/diagrams/modelo_er.png` (o `.mmd`) y checklist final cerrado.  
  - **Criterio de verificación:** Todos los ítems de Definition of Done marcados y documentos SDD sincronizados en `main`.