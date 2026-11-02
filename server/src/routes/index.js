const express = require('express');

const router = express.Router();

// Aquí montaremos las rutas de los módulos.
// Ejemplo futuro:
// router.use('/auth', require('../modules/auth/auth.routes'));

const authRoutes =
    require('../modules/auth/auth.routes');
const categoriasRoutes =
    require('../modules/categorias/categorias.routes');

router.use('/auth', authRoutes);
router.use('/categorias', categoriasRoutes);

module.exports = router;