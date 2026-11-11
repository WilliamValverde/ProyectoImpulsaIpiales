const express = require('express');

const controller = require('./emprendimientos.controller');

const router = express.Router();

router.get('/', controller.listarPublicados);

module.exports = router;

