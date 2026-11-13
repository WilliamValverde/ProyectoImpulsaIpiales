'use strict';

const express = require('express');

const authenticate = require('../../middlewares/authenticate');
const controller   = require('./publicaciones.controller');

const router = express.Router();

// Todos los endpoints de publicaciones requieren sesión autenticada con MFA verificado
router.use(authenticate);

// POST /api/v1/publicaciones
// Registra un nuevo producto o servicio para el emprendimiento del usuario (HU-05)
router.post('/', controller.crear);

// GET /api/v1/publicaciones/mis-publicaciones
// Devuelve las publicaciones del emprendimiento del usuario autenticado
router.get('/mis-publicaciones', controller.listarMisPublicaciones);

module.exports = router;

