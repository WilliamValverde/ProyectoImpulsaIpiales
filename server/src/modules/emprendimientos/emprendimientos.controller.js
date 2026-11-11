const emprendimientosService = require('./emprendimientos.service');

async function listarPublicados(req, res, next) {
  try {
    const emprendimientos =
      await emprendimientosService.obtenerEmprendimientosPublicados();

    res.status(200).json({
      data: emprendimientos,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarPublicados,
};

