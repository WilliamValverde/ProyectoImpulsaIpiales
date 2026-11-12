'use strict';

const emprendimientosService = require('./emprendimientos.service');

/**
 * GET /api/v1/emprendimientos/mi-perfil
 * Retorna el emprendimiento del usuario autenticado.
 * - 200 OK  → datos del emprendimiento
 * - 404 Not Found → el usuario no tiene emprendimiento (el frontend muestra el formulario)
 */
async function obtenerMiPerfil(req, res, next) {
    try {
        const emprendimiento = await emprendimientosService.obtenerPorUsuario(req.user.id);
        res.status(200).json({ data: emprendimiento });
    } catch (error) {
        if (error.status === 404) {
            return res.status(404).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * POST /api/v1/emprendimientos
 * Crea el perfil de emprendimiento para el usuario autenticado.
 * - 201 Created  → emprendimiento creado con estado 'pendiente_revision'
 * - 400 Bad Request → validación de campos obligatorios
 * - 409 Conflict → ya existe un emprendimiento para este usuario
 */
async function crear(req, res, next) {
    try {
        const resultado = await emprendimientosService.registrar(req.user.id, req.body);
        res.status(201).json({
            message: 'Emprendimiento registrado correctamente. Quedará en revisión antes de publicarse.',
            data: resultado,
        });
    } catch (error) {
        if (error.status === 400) {
            return res.status(400).json({ message: error.message });
        }
        if (error.status === 409) {
            return res.status(409).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * GET /api/v1/emprendimientos
 * Retorna la lista de emprendimientos en estado 'publicado' para el catálogo público.
 * - 200 OK → lista de emprendimientos
 */
async function listarPublicados(req, res, next) {
    try {
        const emprendimientos = await emprendimientosService.obtenerEmprendimientosPublicados();
        res.status(200).json({
            data: emprendimientos,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    obtenerMiPerfil,
    crear,
    listarPublicados,
};

