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

export interface PublicacionPublica {
  id_producto: number;
  nombre: string;
  descripcion: string | null;
  tipo: 'producto' | 'servicio';
  precio: number | string | null;
  imagen_url: string | null;
  id_emprendimiento: number;
  nombre_emprendimiento: string;
  id_categoria: number | null;
  nombre_categoria: string | null;
  fecha_publicacion?: string | null;
  fecha_creacion?: string;
}

export type OrdenCatalogo = 'recientes' | 'precio_asc' | 'precio_desc' | 'nombre_asc';

export interface FiltrosPublicacionesPublicas {
  q?: string;
  categoria?: number | string;
  tipo?: 'producto' | 'servicio' | '';
  precioMin?: number | string | null;
  precioMax?: number | string | null;
  orden?: OrdenCatalogo;
}
