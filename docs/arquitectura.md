# Arquitectura de software — Impulsa Ipiales

## 1. Propósito

Este documento describe la arquitectura inicial propuesta para el MVP de Impulsa Ipiales. Es una línea base técnica para que los tres integrantes implementen funcionalidades compatibles entre sí. Los detalles pueden ajustarse después de validar el alcance con el docente.

## 2. Arquitectura general

Se propone una arquitectura web cliente-servidor con tres capas lógicas:

1. **Presentación:** Angular muestra el sitio público, el catálogo y las áreas privadas.
2. **Aplicación:** Node.js + Express expone una API REST, valida solicitudes y aplica las reglas de negocio.
3. **Persistencia:** MySQL almacena cuentas, emprendimientos, publicaciones, reportes, acciones de moderación y visualizaciones.

Angular no se conecta directamente a MySQL. La comunicación entre frontend y backend se realiza mediante HTTP/JSON; Express accede a MySQL.

```text
Navegador
   │
   ▼
Angular (client)
   │ HTTP/JSON — API REST /api/v1
   ▼
Express + Node.js (server)
   ├── rutas y controladores
   ├── servicios / reglas de negocio
   ├── repositorios / consultas SQL
   └── middleware de autenticación, autorización y errores
   │
   ▼
MySQL (impulsa_ipiales)
```

Es un **monolito modular**: se despliega como una API backend, organizada internamente por módulos funcionales. No se proponen microservicios para este MVP.

## 3. Frontend Angular

Estructura acordada dentro de `client/src/app/`:

```text
app/
├── core/          # capacidades transversales: autenticación, guards, interceptores, API
│   ├── auth/          # AuthService: gestión de sesión con signals y sessionStorage
│   ├── guards/        # authGuard: protección funcional de rutas privadas (/panel)
│   └── interceptors/  # authInterceptor: inyección funcional de Authorization: Bearer
├── shared/        # componentes UI reutilizables
├── layout/        # estructura visual pública, emprendedor y administrador
├── features/
│   ├── home/
│   ├── catalog/       # CategoriasPageComponent y catálogo inicial
│   ├── auth/          # RegistroPageComponent, LoginPageComponent, AuthApiService, modelos
│   ├── dashboard/     # PanelPageComponent: vista protegida del emprendedor
│   ├── emprendimientos/
│   ├── publicaciones/
│   ├── moderacion/
│   └── estadisticas/
├── app.config.ts  # Configuración global de proveedores (HttpClient con authInterceptor, router)
├── app.routes.ts  # Rutas /, /registro, /login y /panel (protegida con authGuard)
├── app.ts         # Componente raíz con enlace reactivo a AuthService
├── app.html       # Barra de navegación condicional (sesión activa/inactiva) y router-outlet
└── app.css
```

Angular CLI puede generar `app.ts`, `app.html` y `app.css` (sin sufijo `component`), según la convención seleccionada. Se deben conservar los nombres generados. `app.config.ts` configura proveedores, `app.routes.ts` define la navegación y `provideHttpClient(withInterceptors([authInterceptor]))` habilita el cliente HTTP con soporte de cabecera `Authorization: Bearer <token>`.

La carpeta `features` agrupa el código por funcionalidad; dentro de cada feature se agrupan páginas, componentes, modelos y servicios de acceso a API relacionados.

## 4. Backend Node.js + Express

```text
server/src/
├── config/
│   └── env.js           # Variables de entorno validadas (DB, puerto, JWT, etc.)
├── database/
│   └── pool.js          # Pool de conexiones mysql2/promise
├── middlewares/
│   ├── authenticate.js  # Verificación nativa JWT HS256 y MFA para operaciones de gestión
│   ├── authorize-role.js # Autorización basada en roles (RBAC)
│   ├── error-handler.js # Manejador centralizado de errores sin fuga de detalles internos
│   └── not-found.js     # Captura de rutas no coincidentes (404)
├── modules/
│   ├── auth/
│   │   ├── auth.controller.js  # Controladores de registro, login, perfil y logout
│   │   ├── auth.repository.js  # Consultas SQL (login, perfil, bloqueo por intentos)
│   │   ├── auth.routes.js      # Rutas /registro, /login, /perfil, /logout con rate-limiting
│   │   ├── auth.service.js     # Reglas de negocio (scrypt, control de intentos, MFA)
│   │   ├── jwt.util.js         # Utilidad JWT HS256 nativa con node:crypto y base64url
│   │   └── password.util.js    # Utilidad scrypt nativa con node:crypto
│   ├── emprendimientos/
│   ├── publicaciones/
│   ├── categorias/
│   ├── reportes/
│   ├── moderacion/
│   └── estadisticas/
├── routes/
│   └── index.js
├── app.js
└── server.js
```

Dentro de cada módulo funcional se utilizan:

- `*.routes.js`: endpoints y middleware por ruta.
- `*.controller.js`: transforma solicitudes HTTP en llamadas al servicio y prepara la respuesta.
- `*.service.js`: reglas de negocio y coordinación de operaciones.
- `*.repository.js`: consultas parametrizadas a MySQL.

Responsabilidades transversales:

- `config/env.js`: carga y valida las variables de entorno, incluyendo `jwt: { secret, expiresInSeconds }`.
- `database/pool.js`: administra el pool `mysql2/promise`.
- `middlewares/`: autenticación, autorización, errores y rutas inexistentes.
- `routes/index.js`: reúne las rutas funcionales.
- `app.js`: configura Express, CORS, Helmet, JSON y rutas.
- `server.js`: verifica que MySQL responde e inicia el servidor HTTP.

## 5. Base de datos

Los scripts SQL se mantienen en la raíz del repositorio, en `database/`:

- `00_create_database.sql`: crea el esquema de la base de datos.
- `migrations/001_initial_schema.sql`: crea las tablas iniciales.
- `seeds.sql`: carga categorías de referencia.

El esquema inicial incluye usuarios, categorías de emprendimientos, categorías de publicaciones, emprendimientos, productos/servicios, políticas, aceptaciones, reportes, acciones de moderación y visualizaciones. El detalle está en [modelo-datos.md](modelo-datos.md).

## 6. API y convenciones

- Prefijo de la API: `/api/v1`.
- Formato de intercambio: JSON.
- Ruta de comprobación: `GET /api/v1/health`.
- Endpoints implementados:
  - `GET /api/v1/categorias/emprendimientos` y `GET /api/v1/categorias/publicaciones` (catálogo).
  - `POST /api/v1/auth/registro` (HU-01: registro de emprendedor con limitador de tasa `express-rate-limit` y hash `scrypt`).
  - `POST /api/v1/auth/login` (HU-02: autenticación de usuario con rate limiting, verificación de contraseña con `scrypt`, control de intentos fallidos con bloqueo temporal a los 5 intentos durante 15 minutos, validación de estado activo y emisión de JWT HS256 con soporte MFA).
  - `GET /api/v1/auth/perfil` (HU-02: consulta de datos del usuario autenticado; protegido con `authenticate.js`).
  - `POST /api/v1/auth/logout` (HU-02: cierre de sesión; protegido con `authenticate.js`).
- Códigos HTTP: utilizar códigos semánticos (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429` y `500`).
- Los endpoints privados deben comprobar la identidad del usuario y la propiedad del recurso en el backend.
- Las consultas SQL deben ser parametrizadas.
- Las respuestas de error no deben incluir contraseñas, secretos, tokens ni detalles internos en producción.

## 7. Seguridad implementada

- Almacenamiento de contraseñas con hash nativo `scrypt` (`password.util.js`).
- Emisión y verificación de tokens de autenticación JWT HS256 nativos usando exclusivamente `node:crypto` (`jwt.util.js`) con codificación `base64url` y comparación en tiempo constante (`timingSafeEqual`).
- Mitigación de fuerza bruta en inicio de sesión:
  - Limitador de tasa HTTP por IP (`express-rate-limit` a 10 peticiones cada 15 min).
  - Bloqueo por cuenta en base de datos: tras 5 intentos fallidos consecutivos, `bloqueado_hasta = DATE_ADD(NOW(), INTERVAL 15 MINUTE)`.
  - Mensaje genérico `"Correo electrónico o contraseña incorrectos."` en credenciales inválidas para evitar enumeración de usuarios.
- Protección de endpoints de gestión con middleware `authenticate.js`:
  - Extracción y validación de cabecera `Authorization: Bearer <token>`.
  - Verificación de expiración y de reclamo `mfaVerificado === true` para habilitar acciones de gestión (RNF-03).
- Autorización por rol (`authorize-role.js`): valida que el rol autenticado tenga los privilegios requeridos para el recurso.
- Secretos configurados de manera segura en `server/.env`, excluido de control de versiones.

## 8. Flujo de publicación y moderación

1. El emprendedor completa su perfil y acepta la política vigente.
2. Crea o actualiza una publicación; el backend valida los datos y la relación de propiedad.
3. El contenido queda `pendiente_revision` cuando requiera aprobación.
4. Un administrador autorizado aprueba o rechaza el contenido y se registra la acción.
5. El catálogo público devuelve solo contenido cuyo estado sea `publicado`.
6. Los visitantes pueden reportar un perfil o publicación; el reporte se revisa mediante el módulo de moderación.

## 9. Estado actual conocido

Según el avance verificado del proyecto:

- Se encuentra implementada y verificada la estructura base en `client/` (Angular) y `server/` (Node.js + Express).
- El backend responde correctamente al endpoint de salud `GET /api/v1/health`.
- La base de datos `impulsa_ipiales` está creada e inicializada en la instancia local con sus 10 tablas iniciales.
- Catálogo de categorías disponible (`GET /api/v1/categorias/emprendimientos` y `GET /api/v1/categorias/publicaciones`).
- Registro de emprendedores implementado y verificado (HU-01: `POST /api/v1/auth/registro`).
- **Inicio de sesión y autenticación implementados y verificados (HU-02):**
  - Endpoints backend: `POST /api/v1/auth/login`, `GET /api/v1/auth/perfil` y `POST /api/v1/auth/logout`.
  - Utilidad JWT HS256 nativa en `jwt.util.js` con `node:crypto`.
  - Mitigación de ataques de fuerza bruta en base de datos (conteo de fallos y bloqueo temporal tras 5 intentos).
  - Middlewares transversales `authenticate.js` y `authorize-role.js`.
  - Frontend Angular: `AuthService` (signals, `sessionStorage`), `authInterceptor`, `authGuard`, vista de login (`/login`) con limpieza obligatoria de formulario ante error y panel protegido del emprendedor (`/panel`).
- Pendiente para siguientes historias: segundo factor TOTP (HU-13), registro de emprendimiento (HU-03), gestión de productos y servicios (HU-05 a HU-07), moderación y métricas.
