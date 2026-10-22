const pool = require('../../database/pool');

async function listarEmprendimientos() {
    const [rows] = await pool.execute(`
        SELECT
        id_categoria_emprendimiento AS id,
        nombre,
        descripcion
        FROM categorias_emprendimientos
        WHERE activa = 1
        ORDER BY nombre ASC
    `);

    return rows;
}

async function listarPublicaciones() {
    const [rows] = await pool.execute(`
        SELECT
        id_categoria_publicacion AS id,
        nombre,
        descripcion
        FROM categorias_publicaciones
        WHERE activa = 1
        ORDER BY nombre ASC
    `);

    return rows;
}

module.exports = {
    listarEmprendimientos,
    listarPublicaciones,
};