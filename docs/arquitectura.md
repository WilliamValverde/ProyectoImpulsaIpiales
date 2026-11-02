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
├── shared/        # componentes UI reutilizables
├── layout/        # estructura visual pública, emprendedor y administrador
├── features/
│   ├── home/
│   ├── catalog/
│   ├── auth/
│   ├── dashboard/
│   ├── emprendimientos/
│   ├── publicaciones/
│   ├── moderacion/
│   └── estadisticas/
├── app.config.ts
├── app.routes.ts
├── app.ts
├── app.html
└── app.css
```

Angular CLI puede generar `app.ts`, `app.html` y `app.css` (sin sufijo `component`), según la convención seleccionada. Se deben conservar los nombres generados. `app.config.ts` configura proveedores, `app.routes.ts` define la navegación y `provideHttpClient()` habilita el cliente HTTP.

La carpeta `features` agrupa el código por funcionalidad; dentro de cada feature se podrán agrupar páginas, componentes, modelos y servicios de acceso a API relacionados. No es necesario crear todas las subcarpetas hasta que existan archivos que las justifiquen.

## 4. Backend Node.js + Express

```text
server/src/
├── config/
│   └── env.js
├── database/
│   └── pool.js
├── middlewares/
│   ├── authenticate.js
│   ├── authorize-role.js
│   ├── error-handler.js
│   └── not-found.js
├── modules/
│   ├── auth/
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

Dentro de cada módulo funcional se utilizarán, cuando la funcionalidad lo requiera:

- `*.routes.js`: endpoints y middleware por ruta.
- `*.controller.js`: transforma solicitudes HTTP en llamadas al servicio y prepara la respuesta.
- `*.service.js`: reglas de negocio y coordinación de operaciones.
- `*.repository.js`: consultas parametrizadas a MySQL.

Responsabilidades transversales:

- `config/env.js`: carga y valida las variables de entorno.
- `database/pool.js`: administra el pool `mysql2/promise`.
- `middlewares/`: autenticación, autorización, errores y rutas inexistentes.
- `routes/index.js`: reúne las rutas funcionales.
- `app.js`: configura Express, CORS, Helmet, JSON y rutas.
- `server.js`: verifica que MySQL responde e inicia el servidor HTTP.

Los módulos que aún no se desarrollan pueden permanecer sin archivos internos; no se deben crear capas vacías solo por completar el árbol.

## 5. Base de datos

Los scripts SQL se mantienen en la raíz del repositorio, en `database/`:

- `00_create_database.sql`: crea el esquema de la base de datos.
- `migrations/001_initial_schema.sql`: crea las tablas iniciales.
- `seeds.sql`: carga categorías de referencia.

El esquema inicial incluye usuarios, categorías de emprendimientos, categorías de publicaciones, emprendimientos, productos/servicios, políticas, aceptaciones, reportes, acciones de moderación y visualizaciones. El detalle está en [modelo-datos.md](modelo-datos.md).

Por el momento, las migraciones se ejecutan de forma manual en MySQL Workbench; no se ha incorporado un ejecutor de migraciones desde Node.js. Una vez que una migración se comparta y aplique en el equipo, los cambios posteriores deben agregarse en archivos nuevos numerados, no modificando silenciosamente una migración ya utilizada.

## 6. API y convenciones

- Prefijo de la API: `/api/v1`.
- Formato de intercambio: JSON.
- Ruta de comprobación: `GET /api/v1/health`.
- Endpoints iniciales implementados:
  - `GET /api/v1/categorias/emprendimientos` y `GET /api/v1/categorias/publicaciones` (catálogo).
  - `POST /api/v1/auth/registro` (HU-01: registro de emprendedor con limitador de tasa `express-rate-limit` y hash `scrypt`).
- Códigos HTTP: utilizar códigos semánticos (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422` y `500`, según corresponda).
- Los endpoints privados deben comprobar la identidad del usuario y la propiedad del recurso en el backend.
- Las consultas SQL deben ser parametrizadas.
- Las respuestas de error no deben incluir contraseñas, secretos, tokens ni detalles internos en producción.

Los contratos concretos de cada endpoint deben documentarse al implementarlo para que Angular y Express compartan nombres y formatos.

## 7. Seguridad prevista

- Almacenar contraseñas como hashes con un algoritmo apropiado (no cifrado reversible ni texto plano).
- Incorporar JWT para la autenticación y autorización del backend; su emisión, transporte, expiración y renovación se definirán antes de desarrollar el módulo.
- Añadir segundo factor TOTP para las cuentas que administren contenidos, según la política que valide el equipo con el docente.
- No aceptar el rol de administrador enviado por el formulario público de registro.
- Aplicar middleware de autenticación y autorización, además de verificar la propiedad de cada recurso.
- Mantener los secretos en `server/.env`, ignorado por Git.
- CORS debe permitir solo el origen frontend configurado. CORS no sustituye autorización.
- Aplicar medidas coherentes con el mecanismo de token elegido: si se usan cookies, configurar `credentials` y protección CSRF; si se utiliza `Authorization: Bearer`, no activar credenciales de cookies sin necesitarlas.
- Ocultar por defecto publicaciones pendientes, rechazadas u ocultas.
- Registrar las decisiones de moderación sin guardar secretos de autenticación en logs.

## 8. Flujo de publicación y moderación

1. El emprendedor completa su perfil y acepta la política vigente.
2. Crea o actualiza una publicación; el backend valida los datos y la relación de propiedad.
3. El contenido queda `pendiente_revision` cuando requiera aprobación.
4. Un administrador autorizado aprueba o rechaza el contenido y se registra la acción.
5. El catálogo público devuelve solo contenido cuyo estado sea `publicado`.
6. Los visitantes pueden reportar un perfil o publicación; el reporte se revisa mediante el módulo de moderación.

La necesidad de aprobación previa de cada publicación debe validarse con el docente. Este flujo se propone para el MVP por la preocupación expresada sobre contenidos indebidos.

## 9. Estado actual conocido

Según el avance informado por el equipo y el estado verificado del proyecto:

- Se encuentra implementada y verificada la estructura inicial de carpetas y base técnica en `client/` (Angular) y `server/` (Node.js + Express).
- El backend responde correctamente al endpoint de salud `GET /api/v1/health`.
- Se corrigieron las vulnerabilidades reportadas inicialmente por `npm audit`.
- La base de datos `impulsa_ipiales` está creada e inicializada en la instancia local con sus 10 tablas iniciales mediante la migración `001_initial_schema.sql` y las semillas de categorías cargadas desde `seeds.sql`.
- Los endpoints `GET /api/v1/categorias/emprendimientos` y `GET /api/v1/categorias/publicaciones` están implementados en el backend, verificados y conectados con la aplicación Angular.
- Se encuentra implementado y verificado el endpoint `POST /api/v1/auth/registro` (HU-01) para registro de emprendedores, incorporando hash criptográfico nativo con `node:crypto` (`scrypt`), rate limiting con `express-rate-limit`, validaciones en backend y frontend (Angular) y manejo seguro de respuestas y errores.
- El repositorio remoto se encuentra creado y publicado en GitHub (`ProyectoImpulsaIpiales`).
- El inicio de sesión (HU-02), autenticación y autorización con JWT, segundo factor TOTP, gestión de emprendimientos y publicaciones, moderación, reportes y métricas siguen pendientes de implementación y no deben documentarse como funcionalidades ya implementadas hasta que sean desarrolladas y probadas.
