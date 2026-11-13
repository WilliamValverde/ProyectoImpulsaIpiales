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

module.exports = {
    crear,
    obtenerPorId,
    listarPorEmprendimiento,
};

