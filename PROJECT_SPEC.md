# PROJECT_SPEC.md — MotoStudio
**Proyecto:** MotoStudio | **Versión:** 1.1 | **Fecha:** 03/12/2026 | **Estado:** En revisión  
**Responsable:** Equipo ADSO (Michael Esteban Rubio Pareja & Dayana Andrea Cárdenas Gómez)

> **Etapa SDD:** 2. Especificación | **Propósito:** definir qué construir, para quién, con qué requisitos y cómo comprobarlo.

## 1. Descripción general
**MotoStudio** es una plataforma web interactiva para personalizar motocicletas en tiempo real mediante un visor 3D. Permite explorar un catálogo de vehículos activos, seleccionar componentes específicos y modificar colores, acabados y accesorios compatibles con retroalimentación visual inmediata.

Está dirigida a motociclistas, entusiastas y talleres que buscan previsualizar cambios estéticos antes de realizar modificaciones físicas. Esta primera versión (V1) se enfoca exclusivamente en motocicletas.

## 2. Objetivos
### Objetivo general
Desarrollar una aplicación web moderna, modular y adaptable que permita personalizar visualmente motocicletas en tiempo real mediante un editor 3D interactivo.

### Objetivos específicos
1. Construir un catálogo dinámico con búsqueda por texto, filtros por marca/categoría y visualización 3D fluida desde múltiples ángulos.
2. Permitir la edición en tiempo real de componentes habilitados (colores, acabados y accesorios compatibles) sin recargar la página.
3. Implementar autenticación segura, gestión privada de configuraciones guardadas (CRUD + descarga de capturas) y un panel administrativo para gestionar el inventario y modelos 3D.

## 3. Usuarios y necesidades
- **Visitantes:** Exploran el catálogo de motocicletas activas y prueban libremente el editor 3D sin necesidad de registro.
- **Usuarios registrados:** Acceden a todas las funciones de visitante, además de guardar, consultar, editar, renombrar, eliminar y descargar sus propios diseños.
- **Administradores:** Gestionan marcas, categorías, motocicletas, componentes, colores, acabados, accesorios, reglas de compatibilidad y archivos 3D.
- **Problema:** Falta de herramientas visuales accesibles para comprobar cómo lucen combinaciones de pintura, acabados y accesorios sobre una moto antes de intervenirla físicamente.
- **Beneficio esperado:** Experimentar configuraciones estéticas de forma segura, rápida y reutilizable sin costos ni alteraciones reales en el vehículo.

## 4. Alcance
### Incluye
- Página de inicio, catálogo con búsqueda y filtros, visor 3D (rotación, zoom, vistas predeterminadas y restablecimiento), personalización en tiempo real, registro, inicio/cierre de sesión y recuperación de contraseña, gestión privada de diseños guardados, descarga de imágenes PNG/JPG del modelo y panel administrativo completo.

### No incluye
- Pasarelas de pago, comercio electrónico, venta de repuestos, cotizaciones comerciales, diagnóstico o simulación mecánica, certificación de compatibilidad física real, realidad virtual o aumentada (VR/AR), subida de modelos 3D por usuarios finales, integración con talleres externos ni automóviles en V1.

## 5. Requisitos funcionales
### RF-01 a RF-04 — Autenticación y gestión de cuentas
- **Descripción:** Registro de usuarios, inicio y cierre de sesión con control de roles, y flujo de recuperación de contraseña.
- **Entrada:** Datos de registro, credenciales de acceso o correo de recuperación.
- **Salida:** Token de sesión autenticado, redirección según rol o mensajes claros de validación.

### RF-05 a RF-11 — Catálogo y Visor 3D
- **Descripción:** Listar motocicletas activas, buscar por nombre/modelo, filtrar por marca y categoría, y renderizar el modelo 3D con controles de rotación, zoom y cámaras predeterminadas.
- **Entrada:** Términos de búsqueda, filtros seleccionados, vehículo elegido e interacción del usuario sobre el canvas 3D.
- **Salida:** Listado filtrado de vehículos y escena 3D interactiva cargada correctamente.

### RF-12 a RF-17 — Personalización en tiempo real
- **Descripción:** Seleccionar piezas habilitadas (desde panel o clic en el modelo), cambiar color hexadecimal y acabado (mate, brillante, metálico), acoplar accesorios compatibles, visualizar cambios al instante y restablecer el diseño original.
- **Entrada:** Componente seleccionado, color, acabado, accesorio compatible o acción de restablecimiento.
- **Salida:** Actualización inmediata del material/malla en el visor 3D o restauración del estado base.

### RF-18 a RF-24 — Gestión de diseños ("Mis Diseños")
- **Descripción:** Guardar configuraciones nuevas, listar diseños propios, cargarlos de nuevo en el editor, editarlos, renombrarlos, eliminarlos previa confirmación, advertir sobre cambios sin guardar y descargar capturas en imagen.
- **Entrada:** Nombre del diseño, estado activo de personalización, confirmación de borrado o solicitud de exportación.
- **Salida:** Registro persistido en base de datos y descarga local de archivo de imagen (PNG/JPG).

### RF-25 a RF-28 — Panel Administrativo
- **Descripción:** Administrar marcas, categorías, motocicletas (activación/desactivación), componentes por vehículo, colores, acabados, accesorios, compatibilidades y carga validada de modelos 3D (`.glb`).
- **Entrada:** Formularios administrativos y archivos `.glb` con mallas identificables.
- **Salida:** Catálogo actualizado, archivos almacenados de forma segura y rechazo inmediato de archivos inválidos.

## 6. Requisitos no funcionales
- **RNF-01 (Rendimiento):** Carga de la página principal en ≤ 3 segundos y carga de modelos 3D en ≤ 8 segundos en entorno de pruebas controlado; cambios visuales aplicados sin recargar la página (`RNF-07`).
- **RNF-02 (Seguridad y Privacidad):** Contraseñas almacenadas mediante hash seguro, autenticación y control estricto por roles, validación de datos, integridad referencial en BD (`RNF-11`) y aislamiento total de diseños por propietario (`RNF-08`).
- **RNF-03 (Usabilidad y Accesibilidad):** Interfaz intuitiva y adaptable a escritorio, tableta y móvil (`RNF-10`), con contraste legible y navegación funcional por teclado (`RNF-12`).
- **RNF-04 (Mantenibilidad y Disponibilidad):** Arquitectura modular documentada por capas y manejo controlado de errores de red o carga 3D para evitar operaciones incompletas (`RNF-06`).
- **RNF-05 (Compatibilidad y Calidad Visual):** Funcionamiento verificado en versiones recientes de Chrome, Firefox y Edge, garantizando fidelidad visual en materiales, texturas y mallas 3D (`RNF-09`).

## 7. Tecnologías
| Tecnología | Función | Obligatoria |
|---|---|---|
| React | Interfaz de usuario modular, enrutamiento SPA y estado temporal de edición | Sí |
| Three.js | Renderizado del visor 3D, cámaras, iluminación y mutación de materiales en vivo | Sí |
| Node.js | Servidor backend, API REST, lógica de negocio, autenticación y gestión de archivos | Sí |
| PostgreSQL | Base de datos relacional para usuarios, catálogo, compatibilidades y diseños | Sí |
| Git / GitHub | Control de versiones distribuido, flujo de ramas y revisión de código | Sí |
| Visual Studio Code | Entorno principal de desarrollo y depuración | Sí |

## 8. Arquitectura propuesta
- **Estilo arquitectónico:** Cliente-servidor desacoplado en 4 capas (Presentación, Estado UI, Motor Gráfico 3D y Backend/Persistencia) organizado por módulos funcionales.
- **Motivo:** Aislar el renderizado 3D de las reglas de negocio y de la base de datos evita acoplamiento, facilita el trabajo paralelo entre Frontend y Backend y mejora la mantenibilidad.
- **Componentes principales:** Aplicación Cliente (React), Motor 3D (Three.js), API REST (Node.js), Base de Datos (PostgreSQL) y Almacenamiento de Activos (`.glb`, texturas y capturas).

> La arquitectura técnica detallada y el grafo de dependencias se desarrollan en `PLAN.md`.

## 9. Estructura inicial de carpetas
```text
motostudio/
├── CONSTITUTION.md               # Reglas, stack obligatorio y gobernanza
├── PROJECT_SPEC.md               # Especificación funcional y técnica (este archivo)
├── PLAN.md                       # Arquitectura detallada y fases de construcción
├── TASKS.md                      # Listado de tareas con responsables y estado
├── README.md                     # Guía de instalación y ejecución local
├── frontend/                     # Aplicación cliente (React + Three.js)
│   ├── .env.example
│   ├── public/
│   │   └── assets/               # Recursos estáticos públicos (logos, íconos)
│   └── src/
│       ├── api/                  # Cliente HTTP y configuración de endpoints
│       ├── components/           # Componentes UI reutilizables (Navbar, Modal, Loader)
│       ├── context/              # Estado global (AuthContext, EditorContext)
│       ├── hooks/                # Hooks personalizados (useEditor3D, useAuth)
│       ├── layouts/              # Plantillas de página (PublicLayout, AdminLayout)
│       ├── modules/              # Módulos funcionales desacoplados
│       │   ├── administracion/   # Gestión de inventario y subida de modelos 3D
│       │   ├── catalogo/         # Listado, búsqueda y filtros de motocicletas
│       │   ├── configuraciones/  # Vista "Mis Diseños", renombrado y descarga
│       │   ├── editor3d/         # Escena Three.js, cámaras, luces y carga .glb
│       │   ├── personalizacion/  # Controles de piezas, colores, acabados y accesorios
│       │   └── usuarios/         # Login, registro y recuperación de contraseña
│       ├── pages/                # Vistas principales enrutables
│       ├── routes/               # Protección de rutas públicas, privadas y admin
│       └── utils/                # Formateadores, validadores UI y helpers
├── backend/                      # Servidor API REST (Node.js)
│   ├── .env.example
│   ├── storage/                  # Almacenamiento local de modelos .glb y renders
│   │   ├── models/
│   │   ├── renders/
│   │   └── temp/
│   ├── src/
│   │   ├── config/               # Conexión PostgreSQL, variables de entorno y CORS
│   │   ├── controllers/          # Recepción de peticiones HTTP y respuestas
│   │   ├── middlewares/          # Autenticación JWT, roles Admin, manejo de errores y uploads
│   │   ├── models/               # Consultas y mapeo de entidades de base de datos
│   │   ├── routes/               # Definición de endpoints REST por módulo
│   │   ├── services/             # Reglas de negocio y validación de archivos 3D
│   │   └── validators/           # Esquemas de validación de datos de entrada
│   └── tests/                    # Pruebas automatizadas unitarias y de integración
├── database/                     # Scripts de base de datos PostgreSQL
│   ├── migrations/               # Creación de tablas, llaves y restricciones
│   └── seeds/                    # Datos iniciales (roles, colores, acabados, motos base)
└── docs/                         # Documentación complementaria
    ├── diagrams/                 # Modelo Entidad-Relación (ER) y diagramas de flujo
    └── requirements/             # Matriz de trazabilidad RF/RNF/CA/CP