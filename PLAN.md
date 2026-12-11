# PLAN.md — MotoStudio
**Proyecto:** MotoStudio  
**Versión:** 2.2  
**Fecha:** 2026-12-03  
**Estado:** Aprobado  
**Responsables:** Equipo ADSO (Michael Esteban Rubio Pareja & Dayana Andrea Cárdenas Gómez)

> **Etapa SDD:** 3. Planificación Técnica  
> **Propósito:** Definir de manera clara y detallada cómo se construirá MotoStudio, su arquitectura por capas, el diseño relacional de la base de datos, los contratos de comunicación API REST, el funcionamiento interno del visor 3D, las políticas de seguridad, el manejo de errores y el orden de ejecución por fases.

---

## 1. Arquitectura General del Sistema
Para cumplir con los principios de modularidad y desacoplamiento exigidos en `CONSTITUTION.md §3` y `PROJECT_SPEC.md §8` (`RNF-04`), **MotoStudio** se estructura bajo un modelo **Cliente–Servidor** organizado en **cuatro capas independientes**:

1. **Capa de Interfaz y Navegación (Frontend en React):**
   - Agrupa las páginas principales (`Inicio`, `Catálogo`, `Editor 3D`, `Mis Diseños`, `Autenticación` y `Panel Administrativo`), plantillas (`PublicLayout`, `AdminLayout`) y componentes reutilizables.
   - Su única responsabilidad es renderizar la interfaz adaptable (escritorio, tableta y móvil), capturar las acciones del usuario y proteger visualmente las rutas según el rol activo (`Visitante`, `Usuario`, `Admin`).
   - No contiene reglas de negocio ni realiza llamadas directas a la base de datos.

2. **Capa de Estado en Memoria y Servicios HTTP (React Context, Hooks y API Client):**
   - Administra temporalmente en memoria el estado de la sesión de trabajo mediante `AuthContext` (usuario autenticado y rol) y `EditorContext` (motocicleta seleccionada, pieza activa, color, acabado, accesorios aplicados y bandera `hasUnsavedChanges`).
   - Encapsula todas las peticiones hacia el servidor dentro de `frontend/src/api/`, manejando cabeceras de autorización y respuestas de error de forma centralizada.

3. **Capa de Renderizado 3D (Motor Gráfico en Three.js):**
   - Funciona como un módulo aislado dentro de `frontend/src/modules/editor3d/`, completamente separado de las rutas HTTP y de la lógica de base de datos.
   - Recibe el archivo `.glb` y la configuración visual desde `EditorContext`, renderiza la escena WebGL, controla la cámara orbital y las vistas predeterminadas, y aplica cambios de color, acabado y accesorios en tiempo real sin recargar la página (`RNF-01`).

4. **Capa de Servidor, Lógica de Negocio y Datos (Backend en Node.js + PostgreSQL):**
   - Expone una API REST estructurada por módulos (`routes` → `middlewares` → `validators` → `controllers` → `services` → `models`).
   - Centraliza la seguridad, la encriptación de contraseñas, la verificación de propiedad de diseños, las reglas de compatibilidad de accesorios, el almacenamiento de archivos `.glb` en `backend/storage/models/` y la persistencia relacional en **PostgreSQL** (`RNF-02`).

---

## 2. Diseño Detallado de la Base de Datos (PostgreSQL)
Para garantizar la integridad referencial (`RNF-02 / RNF-11`), el aislamiento privado de cada usuario (`RN-13`) y la conservación de diseños históricos (`RN-17`), el esquema en `database/migrations/` se divide en **13 tablas normalizadas** organizadas en cuatro bloques:

### 2.1 Bloque de Usuarios y Permisos
- **`rol`**: Almacena los perfiles de acceso del sistema (`id`, `nombre`: `'Visitante'`, `'Usuario'`, `'Admin'`).
- **`usuario`**: Registra las cuentas (`id` UUID, `nombre`, `correo` único, `contrasena_hash`, `rol_id`, `token_recuperacion`, `expiracion_token`, `creado_en`).

### 2.2 Bloque de Catálogo y Modelos 3D
- **`marca`**: Catálogo de fabricantes de motocicletas (`id`, `nombre` único, `activo`).
- **`categoria`**: Clasificación por estilo (`id`, `nombre` único — ej. *Sport, Naked, Touring, Adventure, Custom*, `activo`).
- **`vehiculo`**: Información principal de cada motocicleta (`id`, `marca_id`, `categoria_id`, `modelo`, `anio`, `descripcion`, `imagen_portada`, `estado` con valores `'activo'` o `'inactivo'`).
- **`modelo_3d`**: Vincula cada vehículo con su recurso gráfico (`id`, `vehiculo_id` único, `ruta_archivo`, `formato` `'glb'`, `tamano_bytes`, `actualizado_en`).

### 2.3 Bloque de Personalización y Compatibilidad
- **`componente`**: Define las piezas de cada moto (`id`, `vehiculo_id`, `nombre_malla`, `etiqueta_visible`, `editable` booleano, `color_base_hex`, `acabado_base_id`). La combinación `(vehiculo_id, nombre_malla)` es única.
- **`color`**: Paleta oficial disponible (`id`, `nombre`, `codigo_hex` formato `#RRGGBB`, `activo`).
- **`acabado`**: Propiedades de superficie (`id`, `nombre` — *Mate, Brillante, Metálico*, `roughness`, `metalness`, `clearcoat`).
- **`accesorio`**: Catálogo de piezas adicionales (`id`, `nombre`, `tipo`, `descripcion`, `nombre_malla_3d`, `activo`).
- **`compatibilidad`**: Tabla intermedia que restringe qué accesorios pertenecen a cada moto (`id`, `vehiculo_id`, `accesorio_id` con restricción única).

### 2.4 Bloque de Configuraciones Guardadas
- **`configuracion`**: Encabezado del diseño guardado (`id` UUID, `usuario_id`, `vehiculo_id`, `nombre_diseno`, `accesorios_activos` en formato JSONB, `creado_en`, `actualizado_en`).
  - *Regla de integridad (`RN-17`):* La llave foránea `vehiculo_id` usa `ON DELETE RESTRICT` para impedir eliminar físicamente una moto que tenga diseños guardados; en su lugar, el administrador la cambia a `estado = 'inactivo'`.
- **`detalle_configuracion`**: Guarda la personalización exacta de cada pieza (`id`, `configuracion_id`, `componente_id`, `color_id`, `acabado_id`).

---

## 3. Comunicación entre Frontend y Backend (API REST)
Todas las peticiones HTTP se gestionan bajo el prefijo `/api` y devuelven una estructura uniforme en JSON (`{ ok, message, data, errors }`):

### 3.1 Autenticación y Cuentas (`/api/auth`)
- `POST /api/auth/register`: Valida nombre, formato de correo y longitud mínima de contraseña, cifra la clave con hash seguro (`bcrypt`) y crea el usuario con rol `Usuario` (`RF-01`).
- `POST /api/auth/login`: Verifica credenciales y devuelve el token de sesión junto con los datos básicos y rol del usuario (`RF-02`).
- `POST /api/auth/logout` y `GET /api/auth/me`: Cierra la sesión activa o recupera los datos del usuario autenticado al recargar el navegador (`RF-03`).
- `POST /api/auth/recover`: Gestiona la solicitud y actualización segura de contraseña olvidada (`RF-04`).

### 3.2 Catálogo Público (`/api/vehiculos`)
- `GET /api/vehiculos`: Consulta únicamente motocicletas con `estado = 'activo'` y modelo 3D válido (`RN-02`, `RN-03`). Soporta parámetros de búsqueda por texto (`?q=`) y filtros por marca y categoría (`RF-05..07`).
- `GET /api/vehiculos/:id`: Retorna la ficha técnica de la motocicleta, la URL de su archivo `.glb`, sus componentes (indicando cuáles tienen `editable = true`), los colores/acabados activos y únicamente los accesorios registrados en `compatibilidad` para ese vehículo (`RF-08`, `RN-08`).

### 3.3 Gestión Privada de Diseños (`/api/configuraciones`)
- `GET /api/configuraciones` y `GET /api/configuraciones/:id`: Lista y carga el detalle completo de los diseños pertenecientes exclusivamente al usuario autenticado. Si se solicita un diseño de otro usuario, el servidor responde `403 Forbidden` (`RF-19`, `RN-12`, `RN-13`).
- `POST /api/configuraciones`: Guarda un diseño nuevo validando en una transacción que las piezas pertenezcan al vehículo, sean editables y los accesorios sean compatibles (`RF-18`, `RN-11`).
- `PUT /api/configuraciones/:id` y `DELETE /api/configuraciones/:id`: Permite actualizar piezas, renombrar o eliminar un diseño propio previa validación de propietario (`RF-20..22`).

### 3.4 Panel Administrativo (`/api/admin`)
Rutas protegidas por doble validación en servidor (sesión activa + rol `Admin`, `RN-14`):
- `CRUD /api/admin/vehiculos` y `/api/admin/catalogos`: Gestión de marcas, categorías, colores, acabados y motocicletas (incluyendo activación/desactivación lógica, `RF-25`, `RN-17`).
- `CRUD /api/admin/componentes` y `/api/admin/accesorios`: Configuración de mallas editables por motocicleta, accesorios y asignación de compatibilidades (`RF-26`, `RF-27`).
- `POST /api/admin/modelos3d/:vehiculoId`: Recepción del archivo `.glb`, validación de extensión, peso y cabecera binaria `glTF`, almacenamiento en `backend/storage/models/` y vinculación en base de datos (`RF-28`).

---

## 4. Funcionamiento Interno del Editor 3D (Three.js)
El módulo `frontend/src/modules/editor3d/` opera mediante cuatro responsabilidades bien definidas para que cualquier motocicleta cargada funcione de manera dinámica:

1. **Inicialización y Captura de Escena (`SceneManager.js`):**
   - Crea el renderizador WebGL con suavizado de bordes (`antialias: true`), iluminación de estudio de tres puntos para resaltar brillos y sombras, y `preserveDrawingBuffer: true` para permitir exportar imágenes nítidas en formato PNG/JPG (`RF-24`).
   - Ajusta automáticamente el tamaño del visor cuando cambia la resolución de pantalla en escritorio, tableta o móvil (`RNF-03`).

2. **Carga y Mapeo Automático de Mallas (`ModelLoader.js`):**
   - Descarga el archivo `.glb` mostrando el porcentaje de progreso (`RNF-01`), centra el modelo en las coordenadas `(0, 0, 0)` y ajusta su escala automáticamente.
   - Recorre las mallas internas del modelo 3D y las vincula con el `nombre_malla` registrado en PostgreSQL (`RN-04`).
   - Guarda una copia exacta de los materiales originales al cargar el vehículo para que la acción **"Restablecer diseño"** devuelva la motocicleta a su apariencia de fábrica al instante sin volver a descargar el archivo (`RF-17`, `RN-10`).

3. **Control de Cámara y Vistas (`CameraRig.js`):**
   - Configura controles de órbita (`OrbitControls`) para rotar 360° y hacer zoom con límites seguros (`RF-10`), además de botones de acceso rápido hacia vistas predeterminadas: **Frontal**, **Lateral Izquierda**, **Lateral Derecha**, **Trasera** y **General** (`RF-11`).

4. **Personalización en Vivo y Rollback (`MaterialMutator.js`):**
   - Permite seleccionar piezas tanto desde el panel lateral como haciendo clic directamente sobre el modelo 3D (raycasting), bloqueando cualquier componente marcado con `editable = false` (`RF-12`, `RN-05`).
   - Modifica color hexadecimal (`#RRGGBB`) y parámetros físicos de acabado (`roughness`, `metalness`, `clearcoat`) en tiempo real sin recargar la página (`RF-13`, `RF-14`, `RNF-01`).
   - Antes de aplicar un cambio de material, guarda el estado previo; si ocurre algún error o dato inválido, ejecuta un **rollback automático** al último color válido (`PROJECT_SPEC §18`).
   - Activa o desactiva la visibilidad de los accesorios compatibles seleccionados por el usuario (`RF-15`).

---

## 5. Estrategia de Seguridad y Manejo de Errores
### 5.1 Controles de Seguridad (`CONSTITUTION.md §6`, `RNF-02`)
- **Protección de credenciales:** Las contraseñas nunca se guardan en texto plano; se procesan con hash seguro (`bcrypt`) y todas las claves de conexión se almacenan en archivos `.env` excluidos del repositorio Git.
- **Control de acceso estricto:** Cada petición privada valida en el backend que el usuario sea dueño del recurso (`usuario_id`) y que los endpoints administrativos solo acepten usuarios con rol `Admin`.
- **Validación de archivos 3D:** Antes de guardar un archivo `.glb` subido por un administrador, se verifica su extensión, tamaño máximo permitido y cabecera interna para evitar archivos corruptos o maliciosos.

### 5.2 Comportamiento ante Fallos (`PROJECT_SPEC §18`)
- **Fallo al cargar modelo 3D o caída de red:** Se muestra un mensaje claro sobre el visor con un botón de **"Reintentar carga"**, evitando pantallas en blanco o datos corruptos.
- **Catálogo vacío o búsqueda sin resultados:** Se muestra una notificación amigable indicando que no hay motocicletas disponibles bajo esos criterios.
- **Cambios sin guardar:** Si el usuario intenta cerrar la pestaña, cerrar sesión o cambiar de motocicleta teniendo `hasUnsavedChanges = true`, se despliega un diálogo de confirmación antes de descartar su trabajo (`RF-23`).
- **Eliminación de diseños:** Toda acción de borrado exige confirmación explícita mediante ventana modal (`RF-21`).

---

## 6. Estrategia de Pruebas y Criterios de Calidad
Para comprobar el cumplimiento de los **24 Criterios de Aceptación (`CA-01..24`)** y los **33 Casos de Prueba (`CP-01..33`)**:

1. **Pruebas de Backend (`backend/tests/`):** Verificación automatizada de registro/login, encriptación de contraseñas, aislamiento de diseños entre usuarios (`403 Forbidden`), bloqueo de accesorios incompatibles (`422`), permisos de administrador y rechazo de archivos `.glb` inválidos (`CP-01..04`, `CP-19..24`, `CP-29..31`).
2. **Pruebas Funcionales de Interfaz y Visor 3D:** Validación manual documentada de filtros del catálogo, rotación, zoom, vistas de cámara, selección de piezas, cambio de color/acabado en vivo, restablecimiento, alertas de cambios sin guardar y descarga de imágenes PNG/JPG (`CP-05..18`, `CP-24..28`).
3. **Auditoría de Rendimiento, Navegadores y Accesibilidad:**
   - Medición de tiempos de carga verificando inicio en `≤ 3 segundos` y modelos 3D en `≤ 8 segundos` en entorno controlado (`RNF-01`, `CP-32`).
   - Verificación en versiones recientes de **Chrome**, **Firefox** y **Edge** (`RNF-05`, `CP-33`).
   - Revisión del diseño adaptable en móvil (`375px`), tableta (`768px`) y escritorio (`1440px`), contraste de textos y navegación por teclado (`RNF-03`).

---

## 7. Orden de Desarrollo por Fases
El proyecto se ejecutará siguiendo las **7 fases (Fase 0 a Fase 6)** detalladas en `TASKS.md`:

1. **Fase 0 — Preparación:** Repositorio Git (`main`/`develop`), creación de carpetas (`T-02`), servidor base Node.js, migraciones de las 13 tablas en PostgreSQL y carga de datos maestros (`seeds`).
2. **Fase 1 — Catálogo:** Layouts base en React, rutas, endpoints de vehículos activos y vista de catálogo con búsqueda y filtros.
3. **Fase 2 — Visor 3D:** Preparación de modelos `.glb` con mallas nombradas, servicio de archivos estáticos, escena Three.js, cámara orbital y manejo de errores de carga.
4. **Fase 3 — Personalización en Vivo:** Estado global del editor, selección de piezas habilitadas, mutación de color/acabado con rollback, accesorios compatibles y botón de restablecimiento.
5. **Fase 4 — Usuarios y Mis Diseños:** Registro/login/recuperación, protección de rutas, CRUD privado de configuraciones, alerta de cambios sin guardar y exportación de imagen.
6. **Fase 5 — Administración:** Guardas de rol `Admin`, CRUD maestro de catálogo con desactivación lógica, gestión de compatibilidades y subida validada de `.glb`.
7. **Fase 6 — Pruebas y Cierre:** Ejecución de pruebas automatizadas y funcionales, auditoría de rendimiento/navegadores y actualización final de `README.md` y diagramas en `docs/`.

---

