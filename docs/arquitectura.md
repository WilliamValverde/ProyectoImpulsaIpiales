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
│   ├── auth/          # AuthService: gestión de sesión con signals, sessionStorage y MFA
│   ├── guards/        # authGuard: protección funcional de rutas privadas (/panel)
│   └── interceptors/  # authInterceptor: inyección funcional de Authorization: Bearer
├── shared/        # componentes UI reutilizables
├── layout/        # estructura visual pública, emprendedor y administrador
├── features/
│   ├── home/
│   ├── catalog/       # CategoriasPageComponent y catálogo inicial
│   ├── auth/          # RegistroPageComponent, LoginPageComponent (con paso 2FA), AuthApiService, modelos
│   ├── dashboard/     # PanelPageComponent: vista protegida del emprendedor con gestión 2FA y validación de políticas (PoliticasService)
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
│   └── env.js           # Variables de entorno validadas (DB, puerto, JWT, MFA, etc.)
├── database/
│   └── pool.js          # Pool de conexiones mysql2/promise
├── middlewares/
│   ├── authenticate.js  # Verificación nativa JWT HS256 y mfaVerificado para operaciones de gestión
│   ├── authorize-role.js # Autorización basada en roles (RBAC)
│   ├── error-handler.js # Manejador centralizado de errores sin fuga de detalles internos
│   └── not-found.js     # Captura de rutas no coincidentes (404)
├── modules/
│   ├── auth/
│   │   ├── auth.controller.js  # Controladores de registro, login, perfil, logout y MFA
│   │   ├── auth.repository.js  # Consultas SQL (login, perfil, bloqueo por intentos, secretos cifrados MFA)
│   │   ├── auth.routes.js      # Rutas /registro, /login, /perfil, /logout y /mfa/* con rate-limiting
│   │   ├── auth.service.js     # Reglas de negocio (scrypt, control de intentos, TOTP y recuperación)
│   │   ├── jwt.util.js         # Utilidad JWT HS256 nativa con node:crypto y base64url
│   │   ├── password.util.js    # Utilidad scrypt nativa con node:crypto
│   │   └── totp.util.js        # Utilidad TOTP RFC 6238, Base32 y cifrado simétrico AES-256-GCM nativo
│   ├── emprendimientos/
│   ├── publicaciones/
│   ├── categorias/
│   ├── politicas/
│   │   ├── politicas.controller.js  # Controladores de consulta vigente, estado de aceptación y registro
│   │   ├── politicas.repository.js  # Consultas SQL sobre politicas_publicacion y aceptaciones_politicas
│   │   ├── politicas.routes.js      # Rutas /vigente, /estado-aceptacion y /aceptar
│   │   └── politicas.service.js     # Reglas de negocio y registro idempotente de aceptación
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

- `config/env.js`: carga y valida las variables de entorno, incluyendo `jwt: { secret, expiresInSeconds }` y `mfa: { encryptionKey, issuer }`.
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
  - `POST /api/v1/auth/login` (HU-02: autenticación de usuario con rate limiting, verificación de contraseña con `scrypt`, control de intentos fallidos con bloqueo temporal a los 5 intentos durante 15 minutos, validación de estado activo y emisión de JWT HS256 con soporte MFA mediante `mfaToken`).
  - `GET /api/v1/auth/perfil` (HU-02: consulta de datos del usuario autenticado; protegido con `authenticate.js`).
  - `POST /api/v1/auth/logout` (HU-02: cierre de sesión; protegido con `authenticate.js`).
  - `POST /api/v1/auth/mfa/configurar` (HU-13: inicio de configuración MFA; genera secreto temporal cifrado, clave Base32, URI `otpauth://` y código de recuperación único).
  - `POST /api/v1/auth/mfa/activar` (HU-13: activación de MFA confirmando código de 6 dígitos contra el secreto cifrado).
  - `POST /api/v1/auth/mfa/verificar` (HU-13: verificación de segundo factor en login con código TOTP o de recuperación, con rate limiting y bloqueo tras 5 intentos fallidos).
  - `POST /api/v1/auth/mfa/desactivar` (HU-13: desactivación de MFA exigiendo contraseña actual y código TOTP/recuperación).
  - `GET /api/v1/politicas/vigente` (HU-14: consulta de la versión vigente de las políticas de publicación; disponible para consulta previa).
  - `GET /api/v1/politicas/estado-aceptacion` (HU-14: consulta del estado de aceptación de la política vigente para el usuario autenticado; protegido con `authenticate.js`).
  - `POST /api/v1/politicas/aceptar` (HU-14: registro idempotente de la aceptación de la política vigente por el usuario autenticado; protegido con `authenticate.js`).
- Códigos HTTP: utilizar códigos semánticos (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429` y `500`).
- Los endpoints privados deben comprobar la identidad del usuario y la propiedad del recurso en el backend.
- Las consultas SQL deben ser parametrizadas.
- Las respuestas de error no deben incluir contraseñas, secretos, tokens ni detalles internos en producción.

## 7. Seguridad implementada

- Almacenamiento de contraseñas con hash nativo `scrypt` (`password.util.js`).
- Emisión y verificación de tokens de autenticación JWT HS256 nativos usando exclusivamente `node:crypto` (`jwt.util.js`) con codificación `base64url` y comparación en tiempo constante (`timingSafeEqual`).
- Mitigación de fuerza bruta en inicio de sesión y segundo factor:
  - Limitador de tasa HTTP por IP (`express-rate-limit` a 10-15 peticiones cada 15 min).
  - Bloqueo por cuenta en base de datos: tras 5 intentos fallidos consecutivos (en contraseña o en TOTP), `bloqueado_hasta = DATE_ADD(NOW(), INTERVAL 15 MINUTE)`.
  - Mensaje genérico `"Correo electrónico o contraseña incorrectos."` en credenciales inválidas para evitar enumeración de usuarios.
- Protección de endpoints de gestión con middleware `authenticate.js`:
  - Extracción y validación de cabecera `Authorization: Bearer <token>`.
  - Verificación estricta de `mfaVerificado === true` para habilitar acciones de gestión (RNF-03). Cualquier token temporal (`mfaToken`) con `mfaVerificado: false` es denegado con `401` en rutas privadas (CP-10).
- Verificación en dos pasos (TOTP / RFC 6238) y Cifrado Simétrico:
  - Cifrado de secreto y metadatos con `aes-256-gcm` (clave derivada de 32 bytes con SHA-256, IV aleatorio de 12 bytes y authTag de 16 bytes) almacenado en `mfa_secreto_cifrado` sin exponer texto plano (RNF-04).
  - Tolerancia de ±1 ventana (30 segundos) para mitigar desfases de reloj.
  - Protección estricta contra reutilización del mismo código TOTP dentro de la misma ventana de tiempo.
  - Código de recuperación de emergencia con almacenamiento de hash seguro SHA-256 para contingencias.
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
- Inicio de sesión y autenticación implementados y verificados (HU-02: `POST /api/v1/auth/login`, `GET /api/v1/auth/perfil` y `POST /api/v1/auth/logout`).
- **Verificación en dos pasos (TOTP) implementada y verificada (HU-13):**
  - Endpoints backend: `POST /api/v1/auth/mfa/configurar`, `POST /api/v1/auth/mfa/activar`, `POST /api/v1/auth/mfa/verificar` y `POST /api/v1/auth/mfa/desactivar`.
  - Cifrado `aes-256-gcm` en `totp.util.js` con derivación SHA-256 e IV de 12 bytes.
  - Generación Base32 RFC 4648 nativa y cálculo TOTP RFC 6238 nativo.
  - Prevención de ataques de reproducción y código de recuperación único.
  - Frontend Angular: flujo de segundo factor en `/login` con limpieza de inputs ante fallos, y panel de seguridad en `/panel` con activación guiada, clave manual, enlace otpauth, código de recuperación y desactivación protegida.
- **Aceptación de políticas de publicación implementada y verificada (HU-14):**
  - Semilla inicial de políticas en `database/seeds.sql` con versión 1.0 en estado vigente (`politicas_publicacion`).
  - Módulo backend `politicas/` (`politicas.repository.js`, `politicas.service.js`, `politicas.controller.js`, `politicas.routes.js`) con endpoints `GET /api/v1/politicas/vigente`, `GET /api/v1/politicas/estado-aceptacion` y `POST /api/v1/politicas/aceptar`.
  - Integración en frontend Angular con servicio dedicado (`PoliticasService`) y control de acceso en `PanelPageComponent` que oculta y restringe las herramientas de gestión del emprendedor hasta que este lea y acepte explícitamente las políticas de publicación vigentes.
- Pendiente para siguientes historias: registro de emprendimiento (HU-03), gestión de productos y servicios (HU-05 a HU-07), moderación y métricas.
