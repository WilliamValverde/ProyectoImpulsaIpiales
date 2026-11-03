const pool = require('../../database/pool');

const COLUMNAS_PUBLICAS = `
    id_usuario AS id,
    nombre,
    correo,
    rol,
    estado,
    mfa_habilitado AS mfaHabilitado,
    mfa_configurado_en AS mfaConfiguradoEn,
    fecha_registro
`;

async function buscarPorCorreo(correo) {
    const [rows] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE correo = ? LIMIT 1`,
        [correo]
    );

    return rows[0] || null;
}

async function buscarParaLogin(correo) {
    const [rows] = await pool.execute(
        `SELECT
            id_usuario,
            nombre,
            correo,
            password_hash,
            rol,
            estado,
            mfa_habilitado,
            mfa_secreto_cifrado,
            mfa_configurado_en,
            intentos_login_fallidos,
            bloqueado_hasta
        FROM usuarios
        WHERE correo = ?
        LIMIT 1`,
        [correo]
    );

    return rows[0] || null;
}

async function registrarIntentoFallido(idUsuario) {
    await pool.execute(
        `UPDATE usuarios
         SET
            intentos_login_fallidos = intentos_login_fallidos + 1,
            bloqueado_hasta = CASE
                WHEN intentos_login_fallidos + 1 >= 5 THEN DATE_ADD(NOW(), INTERVAL 15 MINUTE)
                ELSE bloqueado_hasta
            END
         WHERE id_usuario = ?`,
        [idUsuario]
    );
}

async function reiniciarIntentosFallidos(idUsuario) {
    await pool.execute(
        `UPDATE usuarios
         SET
            intentos_login_fallidos = 0,
            bloqueado_hasta = NULL
         WHERE id_usuario = ?`,
        [idUsuario]
    );
}

async function buscarPerfilPorId(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE id_usuario = ? LIMIT 1`,
        [idUsuario]
    );

    return rows[0] || null;
}

async function obtenerMfaInfo(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT
            id_usuario,
            correo,
            password_hash,
            rol,
            estado,
            mfa_habilitado,
            mfa_secreto_cifrado,
            mfa_configurado_en,
            intentos_login_fallidos,
            bloqueado_hasta
         FROM usuarios
         WHERE id_usuario = ?
         LIMIT 1`,
        [idUsuario]
    );

    return rows[0] || null;
}

async function guardarSecretoMfa(idUsuario, secretoCifrado) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_secreto_cifrado = ?,
             mfa_habilitado = 0
         WHERE id_usuario = ?`,
        [secretoCifrado, idUsuario]
    );
}

async function activarMfa(idUsuario, secretoCifrado) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_habilitado = 1,
             mfa_secreto_cifrado = ?,
             mfa_configurado_en = NOW()
         WHERE id_usuario = ?`,
        [secretoCifrado, idUsuario]
    );
}

async function desactivarMfa(idUsuario) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_habilitado = 0,
             mfa_secreto_cifrado = NULL,
             mfa_configurado_en = NULL
         WHERE id_usuario = ?`,
        [idUsuario]
    );
}

async function actualizarSecretoMfa(idUsuario, secretoCifrado) {
    await pool.execute(
        `UPDATE usuarios
         SET mfa_secreto_cifrado = ?
         WHERE id_usuario = ?`,
        [secretoCifrado, idUsuario]
    );
}

async function crearUsuario({ nombre, correo, passwordHash }) {
    // rol y estado los asigna MySQL por defecto ('emprendedor' y 'activo').
    const [resultado] = await pool.execute(
        'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
        [nombre, correo, passwordHash]
    );

    return await buscarPerfilPorId(resultado.insertId);
}

module.exports = {
    buscarPorCorreo,
    buscarParaLogin,
    registrarIntentoFallido,
    reiniciarIntentosFallidos,
    buscarPerfilPorId,
    obtenerMfaInfo,
    guardarSecretoMfa,
    activarMfa,
    desactivarMfa,
    actualizarSecretoMfa,
    crearUsuario,
};
