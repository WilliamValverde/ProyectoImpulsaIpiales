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

async function login(req, res, next) {
    try {
        const resultado = await authService.iniciarSesion(req.body);

        res.status(200).json({
            message: 'Inicio de sesión exitoso.',
            data: resultado,
        });
    } catch (error) {
        next(error);
    }
}

async function obtenerPerfil(req, res, next) {
    try {
        const usuario = await authService.obtenerPerfilActual(req.user.id);

        res.status(200).json({
            data: usuario,
        });
    } catch (error) {
        next(error);
    }
}

async function logout(req, res, next) {
    try {
        res.status(200).json({
            message: 'Sesión cerrada correctamente.',
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    registrar,
    login,
    obtenerPerfil,
    logout,
};
