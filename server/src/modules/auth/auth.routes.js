const express = require('express');
const { rateLimit } = require('express-rate-limit');

const controller = require('./auth.controller');
const authenticate = require('../../middlewares/authenticate');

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

const limitadorLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message:
            'Demasiados intentos de inicio de sesión. Inténtalo de nuevo en 15 minutos.',
    },
});

router.post('/registro', limitadorRegistro, controller.registrar);
router.post('/login', limitadorLogin, controller.login);
router.get('/perfil', authenticate, controller.obtenerPerfil);
router.post('/logout', authenticate, controller.logout);

module.exports = router;
