const express = require('express');
const { rateLimit } = require('express-rate-limit');

const controller = require('./auth.controller');

const router = express.Router();

const limitadorRegistro = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiados intentos de registro. Inténtalo de nuevo en unos minutos.',
    },
});

router.post('/registro', limitadorRegistro, controller.registrar);

module.exports = router;
