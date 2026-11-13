import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { EmprendimientoPublico } from '../models/emprendimiento-publico.model';
import { EmprendimientoDetalle } from '../models/emprendimiento-detalle.model';
import { PublicacionCatalogo } from '../models/publicacion-catalogo.model';

@Injectable({
  providedIn: 'root',
})
export class EmprendimientosApiService {
  private readonly http = inject(HttpClient);

  getEmprendimientos(q?: string, categoria?: number): Observable<EmprendimientoPublico[]> {
    let params = new HttpParams();

    if (q && q.trim().length > 0) {
      params = params.set('q', q.trim());
    }

    if (categoria !== undefined && categoria !== null && !isNaN(Number(categoria)) && Number(categoria) > 0) {
      params = params.set('categoria', categoria.toString());
    }

    return this.http
      .get<{ data: EmprendimientoPublico[] }>(
        `${environment.apiUrl}/emprendimientos`,
        { params }
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  obtenerEmprendimientosPublicados(q?: string, categoria?: number): Observable<EmprendimientoPublico[]> {
    return this.getEmprendimientos(q, categoria);
  }

  getEmprendimientoById(id: number): Observable<EmprendimientoDetalle> {
    return this.http
      .get<{ data: EmprendimientoDetalle }>(
        `${environment.apiUrl}/emprendimientos/${id}`
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  getPublicacionesByEmprendimientoId(id: number): Observable<PublicacionCatalogo[]> {
    return this.http
      .get<{ data: PublicacionCatalogo[] }>(
        `${environment.apiUrl}/emprendimientos/${id}/publicaciones`
      )
      .pipe(map((respuesta) => respuesta.data));
  }
}

