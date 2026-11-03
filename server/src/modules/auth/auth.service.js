const authRepository = require('./auth.repository');
const { hashPassword, verifyPassword } = require('./password.util');
const { signToken, verifyToken } = require('./jwt.util');
const {
    generarSecretoBase32,
    generarCodigoRecuperacion,
    hashCodigoRecuperacion,
    generarUriOtpauth,
    cifrarPayloadMfa,
    verificarSegundoFactorConPayload,
} = require('./totp.util');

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
        mfaConfiguradoEn: usuario.mfa_configurado_en,
    };

    // HU-02 / HU-13 / RNF-03: Si MFA está habilitado, emitir mfaToken de corta duración (5 min) sin permisos de gestión
    if (usuario.mfa_habilitado === 1) {
        const mfaToken = signToken(
            {
                sub: usuario.id_usuario,
                rol: usuario.rol,
                mfaVerificado: false,
                proposito: 'mfa_verificacion',
            },
            300 // 5 minutos de validez para completar el segundo factor
        );

        return {
            token: mfaToken,
            tokenTemporal: mfaToken,
            mfaToken,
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

/**
 * HU-13: Inicia la configuración de MFA generando un secreto temporal cifrado.
 * No activa mfa_habilitado hasta que el usuario confirme con un código válido.
 */
async function iniciarConfiguracionMfa(idUsuario) {
    const usuario = await authRepository.buscarPerfilPorId(idUsuario);

    if (!usuario) {
        throw crearError(404, 'Usuario no encontrado.');
    }

    const secret = generarSecretoBase32();
    const codigoRecuperacion = generarCodigoRecuperacion();
    const recoveryCodeHash = hashCodigoRecuperacion(codigoRecuperacion);

    const payload = {
        secret,
        recoveryCodeHash,
        recoveryCodeUsed: false,
        lastUsedCounter: null,
    };

    const secretoCifrado = cifrarPayloadMfa(payload);

    await authRepository.guardarSecretoMfa(idUsuario, secretoCifrado);

    const uriOtpauth = generarUriOtpauth({
        secret,
        correo: usuario.correo,
    });

    return {
        secretoManual: secret,
        uriOtpauth,
        codigoRecuperacion,
    };
}

/**
 * HU-13: Confirma la activación de MFA verificando el código de 6 dígitos
 * contra el secreto temporal cifrado.
 */
async function confirmarActivacionMfa(idUsuario, codigo) {
    if (!codigo || typeof codigo !== 'string' || !/^\d{6}$/.test(codigo.trim())) {
        throw crearError(
            400,
            'Debe ingresar un código numérico válido de 6 dígitos.'
        );
    }

    const info = await authRepository.obtenerMfaInfo(idUsuario);

    if (!info || !info.mfa_secreto_cifrado) {
        throw crearError(
            400,
            'No se ha iniciado la configuración de verificación en dos pasos.'
        );
    }

    const resultado = verificarSegundoFactorConPayload(
        info.mfa_secreto_cifrado,
        codigo.trim()
    );

    if (!resultado.valido) {
        throw crearError(
            400,
            resultado.motivo ||
                'El código de verificación es incorrecto o ha expirado. Verifica la hora de tu dispositivo e inténtalo de nuevo.'
        );
    }

    await authRepository.activarMfa(
        idUsuario,
        resultado.secretoActualizado || info.mfa_secreto_cifrado
    );

    return {
        message: 'Verificación en dos pasos activada exitosamente.',
        mfaHabilitado: true,
    };
}

/**
 * HU-13 / CP-10 / CP-11: Verifica el segundo factor durante el inicio de sesión.
 * Acepta código TOTP de 6 dígitos o código de recuperación de emergencia.
 */
async function verificarSegundoFactor({ mfaToken, codigo }) {
    if (!mfaToken || typeof mfaToken !== 'string') {
        throw crearError(
            400,
            'El token de verificación MFA es obligatorio.'
        );
    }

    if (!codigo || typeof codigo !== 'string' || !codigo.trim()) {
        throw crearError(
            400,
            'Debe ingresar el código de verificación o código de recuperación.'
        );
    }

    let payloadToken;
    try {
        payloadToken = verifyToken(mfaToken);
    } catch {
        throw crearError(
            401,
            'El token de verificación MFA es inválido o ha expirado. Inicie sesión nuevamente.'
        );
    }

    if (!payloadToken || !payloadToken.sub) {
        throw crearError(401, 'Token de verificación no reconocido.');
    }

    const usuario = await authRepository.obtenerMfaInfo(payloadToken.sub);

    if (!usuario) {
        throw crearError(401, 'Usuario no encontrado. Inicie sesión para continuar.');
    }

    if (usuario.estado === 'bloqueado') {
        throw crearError(
            403,
            'Esta cuenta se encuentra suspendida. Contacte al administrador.'
        );
    }

    if (usuario.bloqueado_hasta) {
        const bloqueadoHasta = new Date(usuario.bloqueado_hasta);
        if (bloqueadoHasta.getTime() > Date.now()) {
            throw crearError(
                429,
                'Cuenta temporalmente bloqueada por múltiples intentos fallidos. Intente más tarde.'
            );
        }
    }

    if (usuario.mfa_habilitado !== 1 || !usuario.mfa_secreto_cifrado) {
        throw crearError(
            400,
            'La verificación en dos pasos no está configurada o activa para esta cuenta.'
        );
    }

    const resultado = verificarSegundoFactorConPayload(
        usuario.mfa_secreto_cifrado,
        codigo.trim()
    );

    // CP-11: Código inválido, vencido o ya usado -> incrementar intentos fallidos
    if (!resultado.valido) {
        await authRepository.registrarIntentoFallido(usuario.id_usuario);
        console.warn(
            `[Auth-MFA] Intento fallido de verificación en dos pasos para usuario: ${usuario.correo}`
        );

        throw crearError(
            401,
            resultado.motivo || 'Código de verificación incorrecto, vencido o ya utilizado.'
        );
    }

    // Código válido: reiniciar intentos fallidos y actualizar secreto cifrado
    await authRepository.reiniciarIntentosFallidos(usuario.id_usuario);

    if (resultado.secretoActualizado) {
        await authRepository.actualizarSecretoMfa(
            usuario.id_usuario,
            resultado.secretoActualizado
        );
    }

    const perfil = await authRepository.buscarPerfilPorId(usuario.id_usuario);

    // Emisión del token JWT completo con mfaVerificado = true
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

/**
 * HU-13: Desactiva MFA requiriendo la contraseña actual y código TOTP o de recuperación.
 */
async function desactivarMfa(idUsuario, { password, codigo }) {
    if (!password || typeof password !== 'string') {
        throw crearError(400, 'Debe ingresar su contraseña actual.');
    }

    if (!codigo || typeof codigo !== 'string' || !codigo.trim()) {
        throw crearError(
            400,
            'Debe ingresar un código TOTP o código de recuperación para confirmar.'
        );
    }

    const usuario = await authRepository.obtenerMfaInfo(idUsuario);

    if (!usuario) {
        throw crearError(404, 'Usuario no encontrado.');
    }

    if (usuario.mfa_habilitado !== 1) {
        throw crearError(400, 'La verificación en dos pasos no está activa.');
    }

    const passwordValida = await verifyPassword(password, usuario.password_hash);
    if (!passwordValida) {
        throw crearError(401, 'Contraseña incorrecta.');
    }

    const resCodigo = verificarSegundoFactorConPayload(
        usuario.mfa_secreto_cifrado,
        codigo.trim()
    );

    if (!resCodigo.valido) {
        throw crearError(401, resCodigo.motivo || 'Código de seguridad incorrecto.');
    }

    await authRepository.desactivarMfa(idUsuario);

    return {
        message: 'Verificación en dos pasos desactivada exitosamente.',
        mfaHabilitado: false,
    };
}

module.exports = {
    registrarEmprendedor,
    iniciarSesion,
    obtenerPerfilActual,
    iniciarConfiguracionMfa,
    confirmarActivacionMfa,
    verificarSegundoFactor,
    desactivarMfa,
};
