'use strict';

const publicacionesRepository = require('./publicaciones.repository');
const emprendimientosRepository = require('../emprendimientos/emprendimientos.repository');
const categoriasRepository = require('../categorias/categorias.repository');

const TIPOS_VALIDOS = ['producto', 'servicio'];

/**
 * Crea una nueva publicación (producto o servicio) para el emprendimiento del usuario autenticado (HU-05).
 * - Rechaza con 403 Forbidden si el usuario no tiene emprendimiento registrado.
 * - Valida campos y formatos (tipo, nombre, precio no negativo, categoría activa).
 * - Fuerza siempre el estado a 'pendiente_revision' para moderación (RF-07).
 *
 * @param {number|string} idUsuario
 * @param {object} datos
 * @returns {Promise<object>}
 */
async function crearPublicacion(idUsuario, datos = {}) {
    // 1. Verificar titularidad de emprendimiento registrado (RNF-02)
    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);
    if (!emprendimiento) {
        const error = new Error('Debe registrar su emprendimiento antes de publicar.');
        error.status = 403;
        throw error;
    }

    const {
        tipo,
        nombre: nombreRaw,
        descripcion: descripcionRaw,
        precio: precioRaw,
        id_categoria_publicacion: idCategoriaRaw,
        imagen_url: imagenUrlRaw,
    } = datos;

    // 2. Validación de tipo ('producto' o 'servicio')
    const tipoNormalizado = typeof tipo === 'string' ? tipo.trim().toLowerCase() : '';
    if (!tipoNormalizado || !TIPOS_VALIDOS.includes(tipoNormalizado)) {
        const error = new Error("El tipo de publicación es obligatorio y debe ser 'producto' o 'servicio'.");
        error.status = 400;
        throw error;
    }

    // 3. Validación de nombre
    const nombre = typeof nombreRaw === 'string' ? nombreRaw.trim() : '';
    if (!nombre || nombre.length < 3 || nombre.length > 150) {
        const error = new Error('El nombre de la publicación es obligatorio y debe tener entre 3 y 150 caracteres.');
        error.status = 400;
        throw error;
    }

    // 4. Validación de precio (opcional, pero si se envía debe ser numérico y >= 0)
    let precio = null;
    if (precioRaw !== null && precioRaw !== undefined && precioRaw !== '') {
        const precioNum = Number(precioRaw);
        if (Number.isNaN(precioNum) || !Number.isFinite(precioNum) || precioNum < 0) {
            const error = new Error('El precio no puede ser negativo y debe ser un valor numérico válido.');
            error.status = 400;
            throw error;
        }
        precio = precioNum;
    }

    // 5. Validación de categoría de publicación (opcional)
    let idCategoria = null;
    if (idCategoriaRaw !== null && idCategoriaRaw !== undefined && idCategoriaRaw !== '') {
        const idCatNum = Number(idCategoriaRaw);
        if (!Number.isInteger(idCatNum) || idCatNum <= 0) {
            const error = new Error('Debe seleccionar una categoría de publicación válida.');
            error.status = 400;
            throw error;
        }

        const categoriaActiva = await categoriasRepository.obtenerPublicacionPorId(idCatNum);
        if (!categoriaActiva) {
            const error = new Error('La categoría seleccionada no existe o no se encuentra activa.');
            error.status = 400;
            throw error;
        }
        idCategoria = idCatNum;
    }

    // 6. Normalización de descripción e imagen_url
    const descripcion = typeof descripcionRaw === 'string' && descripcionRaw.trim().length > 0
        ? descripcionRaw.trim()
        : null;

    const imagen_url = typeof imagenUrlRaw === 'string' && imagenUrlRaw.trim().length > 0
        ? imagenUrlRaw.trim()
        : null;

    // 7. Persistir publicación en base de datos con estado forzado 'pendiente_revision'
    const idProducto = await publicacionesRepository.crear(emprendimiento.id_emprendimiento, {
        id_categoria_publicacion: idCategoria,
        tipo: tipoNormalizado,
        nombre,
        descripcion,
        precio,
        imagen_url,
    });

    return {
        id_producto: idProducto,
        id_emprendimiento: emprendimiento.id_emprendimiento,
        tipo: tipoNormalizado,
        nombre,
        descripcion,
        precio,
        id_categoria_publicacion: idCategoria,
        estado: 'pendiente_revision',
    };
}

/**
 * Lista las publicaciones pertenecientes al emprendimiento del usuario autenticado.
 *
 * @param {number|string} idUsuario
 * @returns {Promise<Array<object>>}
 */
async function listarMisPublicaciones(idUsuario) {
    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);
    if (!emprendimiento) {
        return [];
    }

    return publicacionesRepository.listarPorEmprendimiento(emprendimiento.id_emprendimiento);
}

module.exports = {
    crearPublicacion,
    listarMisPublicaciones,
};

