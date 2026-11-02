const pool = require('../../database/pool');

const COLUMNAS_PUBLICAS = `
    id_usuario AS id,
    nombre,
    correo,
    rol,
    estado,
    fecha_registro
`;

async function buscarPorCorreo(correo) {
    const [rows] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE correo = ? LIMIT 1`,
        [correo]
    );

    return rows[0] || null;
}

async function crearUsuario({ nombre, correo, passwordHash }) {
    // rol y estado los asigna MySQL por defecto ('emprendedor' y 'activo').
    const [resultado] = await pool.execute(
        'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
        [nombre, correo, passwordHash]
    );

    const [rows] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE id_usuario = ?`,
        [resultado.insertId]
    );

    return rows[0];
}

module.exports = {
    buscarPorCorreo,
    crearUsuario,
};
