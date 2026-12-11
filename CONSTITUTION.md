# CONSTITUTION.md — MotoStudio
**Proyecto:** MotoStudio  
**Versión:** 1.1  
**Responsable:** Equipo ADSO (Michael Esteban Rubio Pareja & Dayana Andrea Cárdenas Gómez)  
**Fecha:** 03/12/2026  

## 1. Propósito
Este documento establece los principios técnicos, el stack tecnológico obligatorio, las convenciones de codificación, las normas de seguridad, el flujo de control de versiones y las restricciones no negociables que deben respetarse durante todo el desarrollo y mantenimiento del proyecto **MotoStudio**.

**MotoStudio** es una plataforma web interactiva diseñada para personalizar visualmente motocicletas en tiempo real mediante un editor 3D, permitiendo explorar un catálogo activo, seleccionar componentes específicos y modificar colores, acabados y accesorios compatibles con retroalimentación visual inmediata.

Las reglas aquí definidas son de obligatorio cumplimiento tanto para el equipo de desarrollo como para los agentes y herramientas de inteligencia artificial que participen en cualquier etapa del ciclo de vida del software.

## 2. Tecnologías obligatorias
Todas las tecnologías listadas a continuación constituyen la base oficial de MotoStudio. Cualquier propuesta de sustitución, actualización mayor o incorporación de librerías adicionales requiere justificación técnica documentada y aprobación previa del equipo responsable:

| Tecnología | Uso dentro del proyecto |
| :--- | :--- |
| **React** | Construcción de la interfaz de usuario modular, navegación entre vistas, componentes reutilizables y gestión del estado temporal de la sesión de edición. |
| **Three.js** | Renderizado del entorno 3D interactivo, carga y validación de modelos `.glb`, control de iluminación, cámaras, rotación, zoom y mutación de materiales en tiempo real. |
| **Node.js** | Implementación del servidor backend, exposición de la API REST, ejecución de reglas de negocio, autenticación, autorización por roles y gestión de almacenamiento de archivos. |
| **PostgreSQL** | Base de datos relacional para la persistencia íntegra de usuarios, roles, marcas, categorías, vehículos, modelos 3D, componentes, compatibilidades y configuraciones guardadas. |
| **Git / GitHub** | Control de versiones distribuido, administración de ramas (`main`, `develop`, `feat/*`), revisión de cambios entre integrantes y trazabilidad histórica del código. |
| **Visual Studio Code** | Entorno principal de desarrollo, edición de código fuente, depuración y verificación de los documentos de especificación del proyecto. |

## 3. Principios de desarrollo
- **Modularidad y organización del código:** El sistema debe estructurarse en módulos funcionales independientes (`catalogo`, `editor3d`, `personalizacion`, `usuarios`, `configuraciones`, `administracion`) tanto en el cliente como en el servidor, facilitando el mantenimiento evolutivo y el trabajo paralelo del equipo.
- **Separación estricta de responsabilidades:** La interfaz gráfica (React) no debe contener reglas de negocio ni consultas directas a datos; el motor gráfico (Three.js) debe limitarse al renderizado y manipulación visual del modelo 3D; y el backend (Node.js) debe centralizar la validación, seguridad y persistencia en PostgreSQL.
- **Resiliencia y manejo controlado de errores:** Toda operación crítica (autenticación, carga de modelos 3D, aplicación de materiales, guardado de diseños y administración) debe capturar excepciones, informar al usuario con mensajes claros y accionables, y evitar estados inconsistentes o pérdida de información.
- **Optimización y rendimiento:** Los activos gráficos, texturas y modelos 3D deben optimizarse antes de su integración para garantizar tiempos de respuesta ágiles y una experiencia fluida sin recargas de página durante la personalización.
- **Documentación continua:** Todo cambio relevante en la arquitectura, reglas de negocio, endpoints o modelo de datos debe reflejarse oportunamente en `CONSTITUTION.md`, `PROJECT_SPEC.md`, `PLAN.md`, `TASKS.md` y `README.md`.
- **Pruebas y validación verificable:** Ninguna funcionalidad se considerará terminada sin haber superado sus pruebas unitarias, de integración o funcionales vinculadas a los criterios de aceptación (`CA`) y casos de prueba (`CP`).

## 4. Convenciones de programación
### Nombres de archivos
- Utilizar nombres descriptivos en español o inglés técnico consistente que reflejen claramente la responsabilidad del archivo dentro de su carpeta.
- Usar `PascalCase` para componentes de interfaz en React (ej. `EditorCanvas.jsx`, `CatalogoFiltros.jsx`, `ModalConfirmacion.jsx`).
- Usar `camelCase` para servicios, hooks personalizados, controladores, rutas, middlewares y utilidades (ej. `authService.js`, `useEditorState.js`, `vehiculoController.js`).

### Nombres de variables y funciones
- Aplicar `camelCase` para variables, constantes locales, parámetros y funciones (ej. `cargarModelo3D`, `componenteActivo`, `aplicarAcabado`, `verificarCompatibilidad`).
- Aplicar `PascalCase` exclusivamente para componentes React, clases y constructores.
- Emplear nombres semánticos y autoexplicativos; evitar abreviaturas ambiguas o identificadores genéricos de una sola letra fuera de iteradores simples.

### Organización del código
- Respetar estrictamente la jerarquía de directorios establecida en `PROJECT_SPEC.md` (`frontend/`, `backend/`, `database/`, `docs/`).
- Separar los archivos de estilos, servicios de comunicación HTTP, contextos de estado, validadores de entrada, lógica de negocio y recursos gráficos estáticos.
- Mantener funciones pequeñas, cohesivas y con una única responsabilidad clara.

### Comentarios y documentación
- Documentar los flujos complejos del motor 3D (mapeo de mallas, materiales, rollback de color y cámaras), las reglas de compatibilidad de accesorios y los contratos de los endpoints de la API.
- Evitar comentarios redundantes que repitan literalmente lo que hace una línea de código evidente; priorizar el porqué técnico de cada decisión.

## 5. Restricciones no negociables
El proyecto **NO** debe:
1. Incorporar funcionalidades fuera del alcance definido para V1 (pasarelas de pago, comercio electrónico, venta de repuestos, cotizaciones, diagnóstico mecánico, realidad virtual/aumentada o soporte para automóviles) sin aprobación formal.
2. Sustituir ni agregar tecnologías fuera del stack obligatorio definido en la sección 2 sin justificación y aprobación previa.
3. Utilizar modelos 3D, texturas, tipografías o recursos gráficos protegidos por derechos de autor sin licencia válida o autorización expresa.
4. Almacenar contraseñas en texto plano ni subir credenciales, tokens o claves privadas al repositorio remoto.
5. Permitir que un usuario consulte, edite, renombre o elimine configuraciones guardadas pertenecientes a otro usuario.
6. Permitir la carga o renderizado de archivos 3D corruptos, sin validación de formato o sin estructura identificable de componentes.
7. Presentar las personalizaciones visuales del editor como modificaciones mecánicas reales ni certificar compatibilidad física o estructural.

## 6. Reglas de seguridad y privacidad
- **Información que debe protegerse:** Contraseñas de usuario (almacenadas exclusivamente mediante algoritmos de hash criptográfico seguros como `bcrypt`), tokens o sesiones activas, cadenas de conexión a PostgreSQL, variables de entorno (`.env`) y los diseños privados de cada usuario.
- **Datos que no deben almacenarse:** Contraseñas sin cifrar, datos personales sensibles innecesarios para la operación de la plataforma, registros huérfanos sin integridad referencial ni archivos multimedias inválidos o no verificados.
- **Validaciones obligatorias:** Implementar validación estricta de datos de entrada tanto en el cliente como en el servidor; verificar autenticación y autorización basada en roles (`Visitante`, `Usuario`, `Admin`) en cada ruta protegida; y validar extensión, peso y estructura de los archivos `.glb` antes de persistirlos.
- **Servicios externos:** Solo se permite el uso de librerías, paquetes y servicios externos confiables, mantenidos activamente y aprobados dentro de la arquitectura del proyecto.

## 7. Reglas para trabajar con IA
La IA debe:
1. Leer íntegramente `CONSTITUTION.md`, `PROJECT_SPEC.md`, `PLAN.md` y `TASKS.md` antes de generar o modificar código.
2. Respetar sin excepciones las tecnologías obligatorias y las restricciones no negociables definidas en este documento.
3. Seguir la arquitectura por capas y la estructura exacta de carpetas aprobadas.
4. No inventar funcionalidades, rutas, entidades ni dependencias no contempladas en la especificación.
5. Implementar el desarrollo de manera controlada, avanzando una única tarea verificable de `TASKS.md` a la vez.
6. Explicar claramente cada cambio realizado, los archivos afectados, su relación con los requisitos (`RF`/`RNF`) y los riesgos asociados.
7. Informar de inmediato cualquier duda, ambigüedad o contradicción detectada en los documentos antes de asumir soluciones.
8. No declarar ninguna prueba como exitosa sin evidencia real de ejecución; distinguir siempre entre verificaciones realizadas y pruebas pendientes.

## 8. Control de versiones
- **Herramienta:** Git y GitHub.
- **Reglas:**
  - **Convención para mensajes de commit:** Utilizar mensajes claros, breves y descriptivos con prefijos estándar según el tipo de cambio (`feat:` nueva funcionalidad, `fix:` corrección de error, `docs:` documentación, `chore:` configuración o mantenimiento, `refactor:` mejora interna, `test:` pruebas).
  - **Uso de ramas:** Mantener `main` protegida exclusivamente para versiones estables y entregables aprobados; utilizar `develop` como rama principal de integración continua; y crear ramas específicas por tarea o módulo (ej. `feat/catalogo`, `feat/editor-3d`, `fix/validacion-glb`).
  - **Frecuencia de integración de cambios:** Integrar avances hacia `develop` únicamente al finalizar y verificar cada tarea completa, realizando revisión previa entre los integrantes del equipo para evitar conflictos y regresiones.

## 9. Gestión de cambios
Cuando sea necesario modificar una regla, alcance, tecnología o definición técnica del proyecto:
1. Registrar el cambio propuesto en la tabla de historial del documento afectado.
2. Explicar detalladamente la justificación técnica o funcional que motiva la modificación.
3. Evaluar sus consecuencias sobre el alcance, la arquitectura, la base de datos, los tiempos y los demás documentos SDD.
4. Obtener la aprobación explícita de los responsables del equipo ADSO.
5. Actualizar de manera sincronizada todos los documentos correspondientes (`CONSTITUTION.md`, `PROJECT_SPEC.md`, `PLAN.md`, `TASKS.md`).

| Fecha | Cambio | Justificación | Aprobación |
| :--- | :--- | :--- | :--- |
| 01/12/2026 | Creación inicial de `CONSTITUTION.md` | Establecer el marco normativo, técnico y de gobernanza para el desarrollo de MotoStudio V1. | Equipo ADSO |
| 03/12/2026 | Ajuste de stack obligatorio y ampliación normativa | Depurar la tabla tecnológica enfocándola en React, Three.js, Node.js y PostgreSQL, y detallar principios, convenciones y seguridad. | Equipo ADSO |

## 10. Checklist de aprobación
- [ ] Se definieron las tecnologías.
- [ ] Se establecieron los principios de desarrollo.
- [ ] Se documentaron las restricciones.
- [ ] Se definieron las reglas para la IA.
- [ ] Se identificaron consideraciones de seguridad.
- [ ] La constitución fue revisada y aprobada.

**Estado:** En revisión