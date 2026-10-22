# Impulsa Ipiales

Plataforma web publicitaria para fortalecer la visibilidad digital de emprendimientos y comerciantes del municipio de Ipiales, Nariño.

## Propósito y alcance

Impulsa Ipiales será una vitrina digital: permite presentar emprendimientos y consultar sus productos o servicios, con datos de contacto para facilitar el acercamiento entre comerciantes y visitantes. El MVP **no** incluye carrito de compras, pasarela de pagos, pedidos ni comisiones por venta.

El alcance funcional propuesto contempla:

- Sitio público y catálogo.
- Registro e inicio de sesión de emprendedores.
- Gestión del perfil de un emprendimiento y sus publicaciones.
- Autenticación reforzada para proteger las cuentas de gestión.
- Políticas de publicación, reporte de contenido y moderación administrativa.
- Registro de visualizaciones y estadísticas básicas.

Las funcionalidades nuevas derivadas de la retroalimentación del docente se deben validar con el cliente académico y priorizar según el tiempo del curso.

## Stack previsto

- Frontend: Angular.
- Backend: Node.js + Express, API REST.
- Base de datos: MySQL.
- Autenticación prevista: JWT; segundo factor TOTP por definir e implementar.
- Control de versiones: Git y GitHub.

## Estructura de alto nivel

```text
IMPULSA_IPIALES/
├── client/                  # Aplicación Angular
├── database/
│   ├── 00_create_database.sql
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   └── seeds.sql
├── docs/                    # Requisitos y documentación técnica
├── server/                  # API Node.js + Express
│   ├── src/
│   ├── .env                 # Archivo local, no versionar
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Requisitos de desarrollo

- Node.js y npm compatibles con las versiones fijadas por el equipo.
- MySQL 8.0.16 o posterior para el esquema actual (usa restricciones `CHECK` y la colación `utf8mb4_0900_ai_ci`).
- MySQL Workbench u otra herramienta para ejecutar los scripts SQL.

Confirma las versiones instaladas con:

```bash
node --version
npm --version
```

Dentro de `client`:

```bash
npx ng version
```

## Configuración local

### 1. Crear la base de datos

1. Abre una conexión administrativa en MySQL Workbench.
2. Ejecuta `database/00_create_database.sql`.
3. Ejecuta `database/migrations/001_initial_schema.sql` con una cuenta que tenga permisos para crear tablas en `impulsa_ipiales`.
4. Ejecuta `database/seeds.sql` para cargar categorías de referencia.
5. Verifica con `USE impulsa_ipiales; SHOW TABLES;`.

Los scripts deben ejecutarse en ese orden. La migración inicial está pensada para una base vacía. `CREATE TABLE IF NOT EXISTS` evita algunos errores al repetirla, pero **no actualiza tablas existentes** si el esquema cambia. Después de compartir la migración con el equipo, los cambios estructurales deben registrarse en una nueva migración numerada.

### 2. Crear el usuario de la aplicación

No conectes el backend con `root`. Desde una conexión administrativa, crea una cuenta dedicada. Sustituye la contraseña de ejemplo por una contraseña segura:

```sql
CREATE USER 'impulsa_app'@'localhost'
  IDENTIFIED BY 'REEMPLAZA_POR_UNA_CLAVE_SEGURA';

GRANT SELECT, INSERT, UPDATE, DELETE
  ON impulsa_ipiales.*
  TO 'impulsa_app'@'localhost';
```

Estos privilegios son para el funcionamiento normal de la aplicación. Para crear o alterar tablas, utiliza una cuenta de desarrollo/administración controlada; no concedas permisos DDL a la cuenta de ejecución sin necesidad.

Si el usuario ya existe, no repitas `CREATE USER`: verifica sus privilegios con `SHOW GRANTS FOR 'impulsa_app'@'localhost';` y, si hace falta, cambia su contraseña mediante `ALTER USER`.

### 3. Configurar las variables del backend

Copia `server/.env.example` como `server/.env` y completa la contraseña real. El archivo `.env` nunca debe subirse a GitHub.

```dotenv
NODE_ENV=development
PORT=3001
CLIENT_ORIGIN=http://localhost:4200
DB_HOST=localhost
DB_PORT=3306
DB_USER=impulsa_app
DB_PASSWORD=TU_CLAVE_LOCAL
DB_NAME=impulsa_ipiales
```

Los nombres deben coincidir con los usados por `server/src/config/env.js`.

### 4. Instalar dependencias y ejecutar

En una terminal, iniciar el backend:

```bash
cd server
npm ci
npm run dev
```

Si todavía no existe `package-lock.json` en `server`, ejecuta `npm install` una sola vez y versiona `package-lock.json`; luego los integrantes podrán usar `npm ci`.

En otra terminal, iniciar Angular:

```bash
cd client
npm ci
npx ng serve
```

Si el proyecto no tiene `package-lock.json`, ejecutar `npm install` una vez primero.

El backend debe exponer el chequeo de salud en `http://localhost:3001/api/v1/health`; el frontend normalmente estará en `http://localhost:4200`.

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Requisitos funcionales y no funcionales](docs/requisitos.md)
- [Historias de usuario](docs/historias-usuario.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Plan de pruebas](docs/pruebas.md)
- [Guía de colaboración](docs/guia-desarrollo.md)

## Estado del proyecto

Esta documentación describe la línea base propuesta. No significa que todos los módulos estén implementados. Actualiza este apartado a medida que el equipo avance.

- [ ] Estructura inicial de `client` y `server`.
- [ ] Conexión backend–MySQL validada con la cuenta de aplicación.
- [ ] Migración inicial aplicada y esquema verificado.
- [ ] Primer flujo integrado: registro/inicio de sesión y perfil de emprendimiento.
- [ ] Moderación y reportes.
- [ ] Registro de visualizaciones y estadísticas.
- [ ] Pruebas con usuarios del público objetivo.
