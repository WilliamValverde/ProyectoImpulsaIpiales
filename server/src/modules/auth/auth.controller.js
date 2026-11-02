const authService = require('./auth.service');

async function registrar(req, res, next) {
    try {
        const usuario = await authService.registrarEmprendedor(req.body);

        res.status(201).json({
            message: 'Cuenta creada exitosamente.',
            data: usuario,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    registrar,
};
