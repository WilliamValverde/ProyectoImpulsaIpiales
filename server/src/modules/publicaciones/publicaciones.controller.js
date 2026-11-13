'use strict';

const publicacionesService = require('./publicaciones.service');

/**
 * POST /api/v1/publicaciones
 * Registra un nuevo producto o servicio para el emprendimiento del usuario autenticado (HU-05).
 * - 201 Created  → publicación creada con estado 'pendiente_revision'
 * - 400 Bad Request → validación de campos obligatorios o formatos inválidos
 * - 403 Forbidden → el usuario no tiene emprendimiento registrado
 */
async function crear(req, res, next) {
    try {
        const resultado = await publicacionesService.crearPublicacion(req.user.id, req.body);
        res.status(201).json({
            message: 'La publicación ha sido enviada a revisión.',
            data: resultado,
        });
    } catch (error) {
        if (error.status === 400 || error.status === 403) {
            return res.status(error.status).json({ message: error.message });
        }
        next(error);
    }
}

/**
 * GET /api/v1/publicaciones/mis-publicaciones
 * Lista los productos y servicios del emprendimiento del usuario autenticado.
 * - 200 OK → lista de publicaciones
 */
async function listarMisPublicaciones(req, res, next) {
    try {
        const resultado = await publicacionesService.listarMisPublicaciones(req.user.id);
        res.status(200).json({ data: resultado });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    crear,
    listarMisPublicaciones,
};

