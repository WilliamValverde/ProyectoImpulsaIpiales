'use strict';

const emprendimientosRepository = require('./emprendimientos.repository');

/**
 * Retorna el emprendimiento registrado por el usuario.
 * Lanza un error 404 controlado si no existe, para que el
 * controlador pueda informar al frontend que debe mostrar el
 * formulario de registro.
 *
 * @param {number|string} idUsuario
 * @returns {Promise<object>}
 */
async function obtenerPorUsuario(idUsuario) {
    const emprendimiento = await emprendimientosRepository.obtenerPorUsuario(idUsuario);

    if (!emprendimiento) {
        const error = new Error('El usuario aún no tiene un emprendimiento registrado.');
        error.status = 404;
        throw error;
    }

    return emprendimiento;
}

/**
 * Registra un nuevo emprendimiento para el usuario.
 * Valida que el nombre esté presente y detecta el duplicado
 * de clave única (id_usuario) lanzado por MySQL.
 *
 * @param {number|string} idUsuario
 * @param {object} datos
 * @returns {Promise<{ id: number, estado: string }>}
 */
async function registrar(idUsuario, datos) {
    const nombre = datos.nombre?.trim();

    if (!nombre) {
        const error = new Error('El nombre del emprendimiento es obligatorio.');
        error.status = 400;
        throw error;
    }

    try {
        const id = await emprendimientosRepository.crear(idUsuario, { ...datos, nombre });
        return { id, estado: 'pendiente_revision' };
    } catch (err) {
        // ER_DUP_ENTRY indica que el usuario ya tiene un emprendimiento (UNIQUE id_usuario)
        if (err.code === 'ER_DUP_ENTRY') {
            const conflict = new Error('Ya tienes un emprendimiento registrado.');
            conflict.status = 409;
            throw conflict;
        }
        throw err;
    }
}

module.exports = {
    obtenerPorUsuario,
    registrar,
};

