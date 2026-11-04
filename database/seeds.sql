-- Categorías y políticas iniciales para desarrollo local.
-- Compatible con el esquema de migrations/001_initial_schema.sql.
-- Puede ejecutarse repetidamente: actualiza la descripción de categorías existentes
-- y las deja activas, sin utilizar VALUES() en ON DUPLICATE KEY UPDATE.
USE impulsa_ipiales;

INSERT INTO categorias_emprendimientos (nombre, descripcion) VALUES
  ('Alimentos y bebidas', 'Restaurantes, panaderías, cafeterías y alimentos.'),
  ('Ropa y accesorios', 'Prendas de vestir, calzado y accesorios.'),
  ('Belleza y cuidado personal', 'Peluquería, estética y productos de cuidado personal.'),
  ('Hogar y decoración', 'Artículos para el hogar, decoración y mobiliario.'),
  ('Servicios profesionales', 'Servicios técnicos, profesionales y empresariales.'),
  ('Tecnología', 'Productos y servicios tecnológicos.'),
  ('Otros', 'Emprendimientos de otras categorías.')
ON DUPLICATE KEY UPDATE
  descripcion = CASE nombre
    WHEN 'Alimentos y bebidas' THEN 'Restaurantes, panaderías, cafeterías y alimentos.'
    WHEN 'Ropa y accesorios' THEN 'Prendas de vestir, calzado y accesorios.'
    WHEN 'Belleza y cuidado personal' THEN 'Peluquería, estética y productos de cuidado personal.'
    WHEN 'Hogar y decoración' THEN 'Artículos para el hogar, decoración y mobiliario.'
    WHEN 'Servicios profesionales' THEN 'Servicios técnicos, profesionales y empresariales.'
    WHEN 'Tecnología' THEN 'Productos y servicios tecnológicos.'
    WHEN 'Otros' THEN 'Emprendimientos de otras categorías.'
    ELSE descripcion
  END,
  activa = 1;

INSERT INTO categorias_publicaciones (nombre, descripcion) VALUES
  ('Alimentos y bebidas', 'Productos alimenticios y bebidas.'),
  ('Ropa y accesorios', 'Prendas de vestir, calzado y complementos.'),
  ('Belleza y cuidado personal', 'Productos de belleza y cuidado personal.'),
  ('Hogar y decoración', 'Productos para el hogar y la decoración.'),
  ('Servicios profesionales', 'Servicios ofrecidos por profesionales o negocios.'),
  ('Tecnología', 'Productos y servicios tecnológicos.'),
  ('Otros', 'Productos o servicios de otras categorías.')
ON DUPLICATE KEY UPDATE
  descripcion = CASE nombre
    WHEN 'Alimentos y bebidas' THEN 'Productos alimenticios y bebidas.'
    WHEN 'Ropa y accesorios' THEN 'Prendas de vestir, calzado y complementos.'
    WHEN 'Belleza y cuidado personal' THEN 'Productos de belleza y cuidado personal.'
    WHEN 'Hogar y decoración' THEN 'Productos para el hogar y la decoración.'
    WHEN 'Servicios profesionales' THEN 'Servicios ofrecidos por profesionales o negocios.'
    WHEN 'Tecnología' THEN 'Productos y servicios tecnológicos.'
    WHEN 'Otros' THEN 'Productos o servicios de otras categorías.'
    ELSE descripcion
  END,
  activa = 1;

-- Semilla de política de publicación vigente (HU-14)
INSERT IGNORE INTO politicas_publicacion (version, contenido, estado, vigente_desde) VALUES (
  '1.0',
  'Política de Publicación de Impulsa Ipiales (Versión 1.0): Al registrar su emprendimiento y publicar productos o servicios en la plataforma, usted se compromete a suministrar información veraz, clara y verificable. Queda estrictamente prohibido publicar contenido engañoso, suplantación de identidad o de marcas, spam o publicaciones repetitivas no deseadas, contenido ofensivo o discriminatorio, ofertas de productos o actividades ilícitas, así como cualquier material que infrinja derechos de autor o propiedad intelectual de terceros. El incumplimiento de estas normas dará lugar a la moderación, ocultamiento o retiro definitivo de las publicaciones y posibles sanciones sobre la cuenta.',
  'vigente',
  NOW()
);

-- Este archivo carga categorías y la política inicial; no crea usuarios, emprendedores ni administradores.
