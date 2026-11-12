'use strict';

const express = require('express');

const authenticate = require('../../middlewares/authenticate');
const controller   = require('./emprendimientos.controller');

const router = express.Router();

// ==========================================
// Rutas Públicas
// ==========================================
// GET /api/v1/emprendimientos
// Catálogo público: lista emprendimientos en estado 'publicado'
router.get('/', controller.listarPublicados);

// ==========================================
// Rutas Privadas (Requieren sesión autenticada con MFA)
// ==========================================
router.use(authenticate);

// GET /api/v1/emprendimientos/mi-perfil
// Devuelve el emprendimiento del usuario en sesión (404 si no existe)
router.get('/mi-perfil', controller.obtenerMiPerfil);

// POST /api/v1/emprendimientos
// Registra un nuevo emprendimiento para el usuario en sesión (HU-03)
router.post('/', controller.crear);

// PUT /api/v1/emprendimientos/mi-perfil
// Actualiza el emprendimiento del usuario en sesión (HU-04)
router.put('/mi-perfil', controller.actualizar);

module.exports = router;