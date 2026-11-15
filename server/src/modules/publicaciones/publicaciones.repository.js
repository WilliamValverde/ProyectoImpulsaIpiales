'use strict';

const pool = require('../../database/pool');

/**
 * Inserta una nueva publicación (producto o servicio) para el emprendimiento indicado.
 * El estado se fuerza siempre a 'pendiente_revision' para moderación (HU-05).
 *
 * @param {number|string} idEmprendimiento
 * @param {{
 *   id_categoria_publicacion?: number|null,
 *   tipo: 'producto'|'servicio',
 *   nombre: string,
 *   descripcion?: string|null,
 *   precio?: number|null,
 *   imagen_url?: string|null
 * }} datos
 * @returns {Promise<number>} id del producto/servicio insertado
 */
async function crear(idEmprendimiento, datos) {
    const {
        id_categoria_publicacion = null,
        tipo,
        nombre,
        descripcion = null,
        precio = null,
        imagen_url = null,
    } = datos;

    const [result] = await pool.execute(
        `INSERT INTO productos_servicios
            (id_emprendimiento, id_categoria_publicacion, tipo, nombre,
             descripcion, precio, imagen_url, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente_revision')`,
        [
            idEmprendimiento,
            id_categoria_publicacion,
            tipo,
            nombre,
            descripcion,
            precio,
            imagen_url,
        ]
    );

    return result.insertId;
}

/**
 * Obtiene una publicación por su ID cruzando con la categoría.
 *
 * @param {number|string} idProducto
 * @returns {Promise<object|undefined>}
 */
async function obtenerPorId(idProducto) {
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.id_emprendimiento,
            p.id_categoria_publicacion,
            p.tipo,
            p.nombre,
            p.descripcion,
            p.precio,
            p.imagen_url,
            p.estado,
            p.fecha_publicacion,
            p.fecha_creacion,
            p.actualizado_en,
            cp.nombre AS nombre_categoria
        FROM productos_servicios p
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        WHERE p.id_producto = ?`,
        [idProducto]
    );

    return rows[0];
}

/**
 * Lista las publicaciones pertenecientes a un emprendimiento.
 *
 * @param {number|string} idEmprendimiento
 * @returns {Promise<Array<object>>}
 */
async function listarPorEmprendimiento(idEmprendimiento) {
    const [rows] = await pool.execute(
        `SELECT
            p.id_producto,
            p.id_emprendimiento,
            p.id_categoria_publicacion,
            p.tipo,
            p.nombre,
            p.descripcion,
            p.precio,
            p.imagen_url,
            p.estado,
            p.fecha_publicacion,
            p.fecha_creacion,
            p.actualizado_en,
            cp.nombre AS nombre_categoria
        FROM productos_servicios p
        LEFT JOIN categorias_publicaciones cp
            ON p.id_categoria_publicacion = cp.id_categoria_publicacion
        WHERE p.id_emprendimiento = ?
        ORDER BY p.fecha_creacion DESC`,
        [idEmprendimiento]
    );

    return rows;
}

/**
 * Obtiene una publicación verificando también la propiedad del usuario (para validar existencia y titularidad).
 *
 * @param {number|string} idProducto
 * @param {number|string} idUsuario
 * @returns {Promise<object|undefined>}
 */
async function obtenerPorIdYUsuario(idProducto, idUsuario) {
    const [rows] = await pool.execute(
        `SELECT p.id_producto, p.id_emprendimiento, p.estado
        FROM productos_servicios p
        JOIN emprendimientos e ON p.id_emprendimiento = e.id_emprendimiento
        WHERE p.id_producto = ? AND e.id_usuario = ?`,
        [idProducto, idUsuario]
    );

    return rows[0];
}

/**
 * Actualiza una publicación garantizando que pertenece al usuario autenticado (RNF-02).
 * Fuerza estado = 'pendiente_revision' para re-moderación del contenido modificado.
 *
 * @param {number|string} idUsuario
 * @param {number|string} idProducto
 * @param {{
 *   tipo: 'producto'|'servicio',
 *   nombre: string,
 *   descripcion?: string|null,
 *   precio?: number|null,
 *   id_categoria_publicacion?: number|null
 * }} datos
 * @returns {Promise<number>} affectedRows
 */
async function actualizarPorUsuarioYId(idUsuario, idProducto, datos) {
    const {
        tipo,
        nombre,
        descripcion = null,
        precio = null,
        id_categoria_publicacion = null,
        imagen_url = null,
    } = datos;

    const [result] = await pool.execute(
        `UPDATE productos_servicios p
         JOIN emprendimientos e ON p.id_emprendimiento = e.id_emprendimiento
         SET
             p.tipo                     = ?,
             p.nombre                   = ?,
             p.descripcion              = ?,
             p.precio                   = ?,
             p.id_categoria_publicacion = ?,
             p.imagen_url               = COALESCE(?, p.imagen_url),
             p.estado                   = 'pendiente_revision'
         WHERE p.id_producto = ? AND e.id_usuario = ?`,
        [tipo, nombre, descripcion, precio, id_categoria_publicacion, imagen_url, idProducto, idUsuario]
    );

    return result.affectedRows;
}

/**
 * Retira una publicación (soft delete) cambiando su estado a 'retirado'.
 * Garantiza la propiedad mediante JOIN con emprendimientos por id_usuario (RNF-02).
 *
 * @param {number|string} idUsuario
 * @param {number|string} idProducto
 * @returns {Promise<number>} affectedRows
 */
async function retirarPorUsuarioYId(idUsuario, idProducto) {
    const [result] = await pool.execute(
        `UPDATE productos_servicios p
         JOIN emprendimientos e ON p.id_emprendimiento = e.id_emprendimiento
         SET p.estado = 'retirado'
         WHERE p.id_producto = ? AND e.id_usuario = ?`,
        [idProducto, idUsuario]
    );

    return result.affectedRows;
}

module.exports = {
    crear,
    obtenerPorId,
    obtenerPorIdYUsuario,
    listarPorEmprendimiento,
    obtenerPorEmprendimiento: listarPorEmprendimiento,
    actualizarPorUsuarioYId,
    retirarPorUsuarioYId,
};

