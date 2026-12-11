# MotoStudio

Plataforma web para personalizar motocicletas en tiempo real con un visor 3D. Incluye catálogo con búsqueda y filtros, editor de materiales PBR con color personalizado libre, accesorios compatibles, autenticación, galería privada de diseños y panel administrativo.

**Stack obligatorio:** React 18 + Vite · Three.js (@react-three/fiber/drei) · Node.js + Express · PostgreSQL · Git/GitHub.

---

## 1. Características principales

- **Catálogo público:** solo motos `activo` con modelo 3D registrado; búsqueda por texto y filtros por marca/categoría; estado vacío claro.
- **Editor 3D:** rotación 360°, zoom, vistas de cámara (Frontal, Lateral izquierda/derecha, Trasera, General), selección de piezas por panel o clic sobre la malla (raycasting), bloqueo de piezas `editable = false`.
- **Personalización en vivo:** color de la paleta oficial y acabados PBR (Mate, Brillante, Metálico) sin recargar; rollback al último estado válido.
- **Accesorios:** solo se ofrecen los compatibles según la tabla `compatibilidad`; visibilidad sobre mallas `nombre_malla_3d`.
- **Acciones del editor:** Restablecer diseño, Guardar/Actualizar diseño y Descargar captura PNG/JPG.
- **Visitantes:** pueden usar el editor; al guardar se les invita a iniciar sesión y su trabajo se conserva como borrador (sessionStorage) hasta volver autenticados.
- **Mis Diseños:** aislamiento estricto por usuario (`403` para diseños ajenos), abrir en editor, renombrar y eliminar con confirmación modal.
- **Aviso de cambios sin guardar:** al navegar, recargar o cerrar sesión con cambios pendientes.
- **Administración (rol `Admin`):** CRUD de marcas, categorías, colores, acabados, motocicletas con activación lógica, componentes editables, accesorios, matriz de compatibilidad y subida validada de `.glb` (extensión, tamaño y cabecera binaria `glTF`).

## 2. Estructura del proyecto

```text
MotoStudio/
├── CONSTITUTION.md / PROJECT_SPEC.md / PLAN.md / TASKS.md
├── README.md
├── database/
│   ├── migrations/001_init_schema.sql      # 13 tablas + restricciones
│   └── seeds/001_seed_master_data.sql      # roles, admin, catálogo, colores, acabados
├── backend/
│   ├── .env.example
│   ├── storage/models/                     # .glb servidos en /storage
│   ├── scripts/                            # migraciones, seeds, GLB, PostgreSQL embebido
│   ├── src/
│   │   ├── config/                         # env, pool pg, CORS, storage, respuestas
│   │   ├── middlewares/                    # auth JWT, roles, uploads, errores
│   │   ├── validators/
│   │   ├── models/                         # SQL
│   │   ├── services/                       # reglas de negocio
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/                              # node:test + supertest + PostgreSQL embebido
└── frontend/
    ├── .env.example
    ├── public/assets/motos/                # portadas SVG
    ├── public/models/                      # copia pública de los GLB
    └── src/
        ├── api/                            # cliente HTTP + módulos por recurso
        ├── components/                     # Navbar, modales, spinner, errores…
        ├── context/                        # AuthContext, EditorContext
        ├── hooks/                          # useAuth, useEditor3D, useUnsavedChangesWarning
        ├── layouts/                        # PublicLayout, AdminLayout
        ├── modules/
        │   ├── catalogo/
        │   ├── editor3d/                   # SceneManager, ModelLoader, MaterialMutator, CameraRig…
        │   ├── personalizacion/
        │   ├── configuraciones/
        │   ├── administracion/
        │   └── usuarios/
        ├── pages/                          # Inicio, Catálogo, Editor, Mis Diseños, Auth, Admin
        ├── routes/                         # AppRouter, ProtectedRoute, AdminRoute
        ├── styles/
        └── utils/
```

## 3. Requisitos

- Node.js **18.18+** (validado con Node 20/24) y npm.
- PostgreSQL **14+** instalado localmente **o** usar el PostgreSQL 17 embebido incluido como dependencia de desarrollo (`embedded-postgres`).
- Navegador moderno con WebGL (Chrome, Edge o Firefox recientes).

## 4. Puesta en marcha

### 4.1 Variables de entorno

```bash
cd MotoStudio
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edita `backend/.env`:

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/motostudio
JWT_SECRET=un-secreto-largo-y-aleatorio
JWT_EXPIRES_IN=8h
FRONTEND_URL=http://localhost:5173
PUBLIC_BASE_URL=
MAX_GLB_MB=25
```

`frontend/.env`:

```env
VITE_API_URL=http://localhost:4000/api
VITE_STORAGE_URL=http://localhost:4000/storage
```

### 4.2 Instalar dependencias

```bash
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### 4.3 Base de datos

**Opción A — PostgreSQL instalado.**

```bash
# Crea la base (psql o pgAdmin)
createdb -U postgres motostudio

cd backend
npm run db:migrate     # aplica database/migrations/001_init_schema.sql
npm run db:seed        # datos maestros + usuarios de prueba
```

**Opción B — PostgreSQL embebido (sin instalar nada).**

```bash
cd backend
npm run db:embedded    # terminal 1; crea esquema y seeds en el puerto 55432
```

Ajusta `backend/.env` con la URL que imprime el proceso:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:55432/motostudio
```

### 4.4 Modelos 3D

El repositorio incluye modelos de muestra (`backend/storage/models/*.glb` y `frontend/public/models/*.glb`). Si faltan:

```bash
cd backend
npm run models:generate
```

Genera seis variantes con silueta según la categoría (`naked`, `sport`, `turismo`, `adventure`, `cruiser`, `enduro`) más una demo. Cada modelo usa mallas nombradas: `tanque`, `carenado`, `guardabarro_delantero`, `guardabarro_trasero`, `asiento`, `llanta_delantera`, `llanta_trasera`, `motor`, `manubrio`, `escape`, `horquilla`, y accesorios `alforjas`, `cupula`, `escape_deportivo`, `defensas`, `baul`, `portaequipajes`, `parabrisas_alto`, `protector_carter`.

### 4.5 Ejecutar

```bash
# Terminal 1 (si aplica): base de datos embebida
cd backend && npm run db:embedded

# Terminal 2: API
cd backend && npm start        # o npm run dev (watch)
# Health: http://localhost:4000/api/health

# Terminal 3: frontend
cd frontend && npm run dev
# http://localhost:5173
```

Compilación de producción del cliente:

```bash
cd frontend
npm run build
npm run preview
```

> Si abres el build con `vite preview` (puerto 4173), agrega ese origen a `FRONTEND_URL` en `backend/.env`, por ejemplo `FRONTEND_URL=http://localhost:5173,http://localhost:4173`, y reinicia la API para permitir CORS.

## 5. Usuarios de prueba (seed)

| Rol | Correo | Contraseña |
|---|---|---|
| Admin | `admin@motostudio.com` | `Admin123*` |
| Usuario | `demo@motostudio.com` | `Demo123*` |

Las contraseñas se almacenan hasheadas con bcrypt (`$2a$...`); cámbialas en producción.

## 6. API REST

Todas las respuestas usan `{ ok, message, data, errors }`. Prefijo `/api`.

| Método y ruta | Descripción |
|---|---|
| `GET /api/health` | Estado del servicio. |
| `POST /api/auth/register` | Registro con validación y hash bcrypt. |
| `POST /api/auth/login` | Login con JWT (incluye rol). |
| `POST /api/auth/logout` | Cierre de sesión (requiere token). |
| `GET /api/auth/me` | Perfil del usuario autenticado. |
| `POST /api/auth/recover` | Solicitar token o restablecer contraseña (`token` + `nuevaContrasena`). |
| `GET /api/vehiculos?q=&marcaId=&categoriaId=` | Catálogo activo + filtros. |
| `GET /api/vehiculos/:id` | Detalle con componentes, colores, acabados y accesorios compatibles. |
| `POST /api/colores` | Crea o reutiliza un color personalizado por código `#RRGGBB`. |
| `GET/POST /api/configuraciones` | Listar/crear diseños propios. |
| `GET/PUT/DELETE /api/configuraciones/:id` | Leer/editar/eliminar diseño propio (`403` si es ajeno). |
| `GET /api/admin/resumen` | Métricas administrativas. |
| `GET /api/admin/catalogos` | Marcas, categorías, colores y acabados. |
| `CRUD /api/admin/marcas`, `/categorias`, `/colores`, `/acabados` | Catálogos maestros (desactivación lógica salvo acabados). |
| `CRUD /api/admin/vehiculos` + `PATCH /api/admin/vehiculos/:id/estado` | Inventario y activación lógica. |
| `CRUD /api/admin/componentes` | Piezas editables por vehículo. |
| `CRUD /api/admin/accesorios` | Catálogo de accesorios. |
| `GET/POST /api/admin/compatibilidad`, `DELETE /:id` | Matriz de compatibilidad. |
| `POST /api/admin/modelos3d/:vehiculoId` | Subida `.glb` validada (campo `modelo`). |
| `GET /storage/models/...` | Archivos estáticos con CORS. |

**Códigos esperados:** `401` sin sesión · `403` recurso ajeno o rol insuficiente · `404` inexistente · `409` duplicados/FK · `422` validación, pieza bloqueada, accesorio incompatible o GLB inválido · `413` archivo demasiado grande.

## 7. Pruebas automatizadas

```bash
cd backend
npm test
```

- `tests/auth.test.js`: validaciones, bcrypt, duplicados, login genérico, `/me`, recuperación y logout.
- `tests/configuraciones.test.js`: creación, aislamiento entre usuarios (`403`), compatibilidad (`422`), piezas bloqueadas, moto inactiva, renombrado y borrado.
- `tests/colores.test.js`: creación y reutilización de colores personalizados, validación hexadecimal y uso en un diseño guardado.
- `tests/admin.test.js`: guardas de rol, CRUD de marcas, subida `.glb` (extensión/corrupto/válido), servicio estático con CORS, activación lógica y matriz de compatibilidad.
- `tests/glbValidator.test.js`: validación de cabecera GLB, versión, chunks, JSON, mallas y nodos.

Cada suite levanta su propio PostgreSQL 17 embebido en un puerto aislado y aplica migraciones + seeds. **No requiere una base externa.** Resultado de referencia: **36/36 pruebas aprobadas**.

Evidencias y auditoría: `docs/requirements/reporte_pruebas_e2e.md` y `docs/requirements/auditoria_rnf.md`.

## 8. Seguridad y reglas de negocio

- Contraseñas con bcrypt (10 rondas) y respuestas de login genéricas.
- JWT firmado con `JWT_SECRET`; rutas privadas exigen `Authorization: Bearer`.
- Aislamiento de diseños por `usuario_id` → `403` ante acceso ajeno.
- Compatibilidad de accesorios validada en servidor → `422`.
- Integridad referencial: 13 tablas, FKs, `UNIQUE`, `CHECK`, `configuracion.vehiculo_id ON DELETE RESTRICT` (los diseños históricos sobreviven a la desactivación de motos).
- Subida `.glb`: extensión, peso máximo (`MAX_GLB_MB`) y cabecera binaria `glTF` v2 con chunk JSON y mallas/nodos.
- Archivos `.env` excluidos del repositorio; errores 5xx no exponen trazas internas.

## 9. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `No fue posible comunicarse con el servidor` | API detenida o CORS | Arranca `npm start` en `backend` y verifica `FRONTEND_URL` en `.env`. |
| Error de conexión a PostgreSQL | URL/puerto incorrectos | Usa `npm run db:embedded` y copia la URL impresa en `DATABASE_URL`. |
| Catálogo vacío | Sin seeds o sin modelos | Ejecuta `npm run db:seed` y `npm run models:generate`. |
| El visor muestra “modelo de respaldo” | `.glb` no accesible o corrupto | Verifica `/storage/models/...`, regenera el modelo o vuelve a subirlo desde Admin. |
| `401` tras recargar | Token expirado | Vuelve a iniciar sesión. |
| `403` en `/admin` | Cuenta sin rol Admin | Usa `admin@motostudio.com`. |

## 10. Trazabilidad

La matriz completa RF/RNF/RN/CA/CP está en `PROJECT_SPEC.md`, `PLAN.md` y `TASKS.md`. Diagramas Mermaid en `docs/diagrams/`.
