const path = require('node:path');
const dotenv = require('dotenv');

// Carga el archivo .env ubicado en la raíz de server.
dotenv.config({
    path: path.resolve(__dirname, '../../.env'),
});

function required(name) {
    const value = process.env[name];

    if (!value || !value.trim()) {
        throw new Error(
        `Falta configurar la variable de entorno ${name} en server/.env`
        );
    }

    return value.trim();
}

function positiveInteger(name, defaultValue) {
    const rawValue = process.env[name];

    if (rawValue === undefined || rawValue.trim() === '') {
        return defaultValue;
    }

    const value = Number(rawValue);

    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(
        `La variable de entorno ${name} debe ser un entero positivo`
        );
    }

    return value;
}

const env = Object.freeze({
    nodeEnv: process.env.NODE_ENV || 'development',

    port: positiveInteger('PORT', 3001),

    clientOrigin:
        process.env.CLIENT_ORIGIN || 'http://localhost:4200',

    db: Object.freeze({
        host: required('DB_HOST'),
        port: positiveInteger('DB_PORT', 3306),
        user: required('DB_USER'),
        password: required('DB_PASSWORD'),
        name: required('DB_NAME'),
    }),
});

module.exports = env;