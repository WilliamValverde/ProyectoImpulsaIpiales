const pool = require('../../database/pool');

const COLUMNAS_PUBLICAS = `
    id_usuario AS id,
    nombre,
    correo,
    rol,
    estado,
    mfa_habilitado AS mfaHabilitado,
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
    crearUsuario,
};
