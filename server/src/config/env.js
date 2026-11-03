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

const nodeEnv = process.env.NODE_ENV || 'development';

function getJwtSecret() {
    const raw = process.env.JWT_SECRET;

    if (raw && raw.trim()) {
        return raw.trim();
    }

    if (nodeEnv === 'production') {
        throw new Error(
            'Falta configurar la variable de entorno JWT_SECRET en server/.env para el entorno de producción'
        );
    }

    // Valor seguro de respaldo para desarrollo local si aún no se definió en server/.env
    return 'impulsa_ipiales_dev_jwt_secret_key_minimum_32_characters_long_for_security';
}

function getMfaEncryptionKey() {
    const raw = process.env.MFA_ENCRYPTION_KEY;

    if (raw && raw.trim()) {
        return raw.trim();
    }

    if (nodeEnv === 'production') {
        throw new Error(
            'Falta configurar la variable de entorno MFA_ENCRYPTION_KEY en server/.env para el entorno de producción'
        );
    }

    // Valor determinista y seguro de respaldo en desarrollo si no se definió en server/.env
    return 'impulsa_ipiales_dev_mfa_aes256_key_32_bytes_safe!';
}

const env = Object.freeze({
    nodeEnv,

    port: positiveInteger('PORT', 3001),

    clientOrigin:
        process.env.CLIENT_ORIGIN || 'http://localhost:4200',

    jwt: Object.freeze({
        secret: getJwtSecret(),
        expiresInSeconds: positiveInteger('JWT_EXPIRES_IN_SECONDS', 28800),
    }),

    mfa: Object.freeze({
        encryptionKey: getMfaEncryptionKey(),
        issuer: (process.env.MFA_ISSUER && process.env.MFA_ISSUER.trim()) || 'Impulsa Ipiales',
    }),

    db: Object.freeze({
        host: required('DB_HOST'),
        port: positiveInteger('DB_PORT', 3306),
        user: required('DB_USER'),
        password: required('DB_PASSWORD'),
        name: required('DB_NAME'),
    }),
});

module.exports = env;
