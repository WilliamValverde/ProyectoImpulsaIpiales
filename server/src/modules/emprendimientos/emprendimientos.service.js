const emprendimientosRepository = require('./emprendimientos.repository');

async function obtenerEmprendimientosPublicados() {
  return emprendimientosRepository.obtenerEmprendimientosPublicados();
}

module.exports = {
  obtenerEmprendimientosPublicados,
};

