'use strict';

const express = require('express');

const authenticate = require('../../middlewares/authenticate');
const uploadImagen = require('../../middlewares/upload-imagen');
const controller   = require('./publicaciones.controller');

const router = express.Router();

// ==========================================
// Rutas Públicas
// ==========================================
// GET /api/v1/publicaciones
// Listado global de productos y servicios publicados (con búsqueda, categoría, tipo, precio y orden)
router.get('/', controller.listarPublicas);

// Todos los endpoints de gestión privada requieren sesión autenticada con MFA verificado
router.use(authenticate);

// POST /api/v1/publicaciones
// Registra un nuevo producto o servicio para el emprendimiento del usuario (HU-05)
router.post('/', uploadImagen.single('imagen'), controller.crear);

// GET /api/v1/publicaciones/mis-publicaciones
// Devuelve las publicaciones del emprendimiento del usuario autenticado
router.get('/mis-publicaciones', controller.listarMisPublicaciones);

// PUT /api/v1/publicaciones/:id
// Actualiza un producto o servicio propio; fuerza re-moderación (HU-06)
router.put('/:id', uploadImagen.single('imagen'), controller.actualizar);

// PATCH /api/v1/publicaciones/:id/retirar
// Retira (soft delete) una publicación propia sin eliminación física (HU-07)
router.patch('/:id/retirar', controller.retirar);

module.exports = router;

