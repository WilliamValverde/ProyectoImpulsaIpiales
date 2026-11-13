export interface PublicacionCatalogo {
  id: number;
  id_producto?: number;
  id_emprendimiento?: number;
  id_categoria_publicacion?: number | null;
  tipo: 'producto' | 'servicio';
  nombre: string;
  descripcion: string | null;
  precio: number | string | null;
  imagen_url: string | null;
  estado: string;
  fecha_publicacion?: string | null;
  fecha_creacion?: string;
  nombre_categoria?: string | null;
}

