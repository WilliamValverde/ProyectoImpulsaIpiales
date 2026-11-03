const authRepository = require('./auth.repository');
const { hashPassword, verifyPassword } = require('./password.util');
const { signToken } = require('./jwt.util');

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MENSAJE_CORREO_DUPLICADO =
    'Ya existe una cuenta registrada con este correo electrónico.';
const MENSAJE_CREDENCIALES_INVALIDAS =
    'Correo electrónico o contraseña incorrectos.';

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

async function iniciarSesion(payload) {
    const datos = payload && typeof payload === 'object' ? payload : {};
    const rawCorreo = datos.correo;
    const rawPassword = datos.password;

    if (
        typeof rawCorreo !== 'string' ||
        rawCorreo.trim() === '' ||
        typeof rawPassword !== 'string' ||
        rawPassword === ''
    ) {
        throw crearError(400, 'El correo electrónico y la contraseña son obligatorios.');
    }

    const correo = rawCorreo.trim().toLowerCase();
    const password = rawPassword;

    const usuario = await authRepository.buscarParaLogin(correo);

    // CP-05: Si el usuario no existe, responde 401 con mensaje genérico
    if (!usuario) {
        throw crearError(401, MENSAJE_CREDENCIALES_INVALIDAS);
    }

    // Cuenta suspendida administrativamente
    if (usuario.estado === 'bloqueado') {
        throw crearError(
            403,
            'Esta cuenta se encuentra suspendida. Contacte al administrador.'
        );
    }

    // Bloqueo temporal por intentos fallidos
    if (usuario.bloqueado_hasta) {
        const bloqueadoHasta = new Date(usuario.bloqueado_hasta);
        if (bloqueadoHasta.getTime() > Date.now()) {
            throw crearError(
                429,
                'Cuenta temporalmente bloqueada por múltiples intentos fallidos. Intente más tarde.'
            );
        }
    }

    // Verificación de credencial con scrypt
    const passwordValida = await verifyPassword(password, usuario.password_hash);

    if (!passwordValida) {
        await authRepository.registrarIntentoFallido(usuario.id_usuario);
        console.warn(
            `[Auth] Intento fallido de inicio de sesión para el usuario: ${correo}`
        );
        throw crearError(401, MENSAJE_CREDENCIALES_INVALIDAS);
    }

    // Credenciales correctas: reiniciar contador de intentos fallidos
    await authRepository.reiniciarIntentosFallidos(usuario.id_usuario);

    const perfil = {
        id: usuario.id_usuario,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        estado: usuario.estado,
        mfaHabilitado: Boolean(usuario.mfa_habilitado),
    };

    // HU-02 / RNF-03: Si MFA está habilitado, emitir token provisional sin permisos de gestión
    if (usuario.mfa_habilitado === 1) {
        const tokenTemporal = signToken({
            sub: usuario.id_usuario,
            rol: usuario.rol,
            mfaVerificado: false,
        });

        return {
            token: tokenTemporal,
            tokenTemporal,
            requiereMfa: true,
            usuario: perfil,
        };
    }

    // CP-04: Login válido sin MFA habilitado
    const token = signToken({
        sub: usuario.id_usuario,
        rol: usuario.rol,
        mfaVerificado: true,
    });

    return {
        token,
        requiereMfa: false,
        usuario: perfil,
    };
}

async function obtenerPerfilActual(idUsuario) {
    if (!idUsuario) {
        throw crearError(401, 'No autorizado. Inicie sesión para continuar.');
    }

    const usuario = await authRepository.buscarPerfilPorId(idUsuario);

    if (!usuario) {
        throw crearError(404, 'Usuario no encontrado.');
    }

    if (usuario.estado === 'bloqueado') {
        throw crearError(
            403,
            'Esta cuenta se encuentra suspendida. Contacte al administrador.'
        );
    }

    return usuario;
}

module.exports = {
    registrarEmprendedor,
    iniciarSesion,
    obtenerPerfilActual,
};
