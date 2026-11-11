const pool = require('../../database/pool');

async function obtenerEmprendimientosPublicados() {
  const [rows] = await pool.execute(`
    SELECT
      e.id_emprendimiento AS id,
      e.nombre,
      e.descripcion,
      e.imagen_url,
      ce.nombre AS categoria
    FROM emprendimientos e
    LEFT JOIN categorias_emprendimientos ce
      ON ce.id_categoria_emprendimiento = e.id_categoria_emprendimiento
    WHERE e.estado = 'publicado'
    ORDER BY e.nombre ASC
  `);

  return rows;
}

module.exports = {
  obtenerEmprendimientosPublicados,
};

