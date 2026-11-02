const authRepository = require('./auth.repository');
const { hashPassword } = require('./password.util');

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MENSAJE_CORREO_DUPLICADO =
    'Ya existe una cuenta registrada con este correo electrónico.';

function crearError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validarRegistro(payload) {
    const datos = payload && typeof payload === 'object' ? payload : {};

    if (typeof datos.nombre !== 'string' || datos.nombre.trim() === '') {
        throw crearError(400, 'El nombre es obligatorio.');
    }

    const nombre = datos.nombre.trim();

    if (nombre.length < 2 || nombre.length > 120) {
        throw crearError(400, 'El nombre debe tener entre 2 y 120 caracteres.');
    }

    if (typeof datos.correo !== 'string' || datos.correo.trim() === '') {
        throw crearError(400, 'El correo electrónico es obligatorio.');
    }

    const correo = datos.correo.trim().toLowerCase();

    if (correo.length > 254 || !REGEX_CORREO.test(correo)) {
        throw crearError(
            400,
            'Ingresa un correo electrónico válido de máximo 254 caracteres.'
        );
    }

    const password = datos.password;

    if (typeof password !== 'string' || password === '') {
        throw crearError(400, 'La contraseña es obligatoria.');
    }

    if (password.length < 8 || password.length > 72) {
        throw crearError(
            400,
            'La contraseña debe tener entre 8 y 72 caracteres.'
        );
    }

    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        throw crearError(
            400,
            'La contraseña debe contener al menos una letra y un número.'
        );
    }

    return { nombre, correo, password };
}

async function registrarEmprendedor(payload) {
    const { nombre, correo, password } = validarRegistro(payload);

    const existente = await authRepository.buscarPorCorreo(correo);

    if (existente) {
        throw crearError(409, MENSAJE_CORREO_DUPLICADO);
    }

    const passwordHash = await hashPassword(password);

    try {
        return await authRepository.crearUsuario({
            nombre,
            correo,
            passwordHash,
        });
    } catch (error) {
        if (error && error.code === 'ER_DUP_ENTRY') {
            throw crearError(409, MENSAJE_CORREO_DUPLICADO);
        }

        throw error;
    }
}

module.exports = {
    registrarEmprendedor,
};
