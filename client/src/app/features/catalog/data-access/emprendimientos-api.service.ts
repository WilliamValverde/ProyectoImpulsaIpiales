import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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

  obtenerEmprendimientosPublicados(): Observable<EmprendimientoPublico[]> {
    return this.http
      .get<{ data: EmprendimientoPublico[] }>(
        `${environment.apiUrl}/emprendimientos`
      )
      .pipe(map((respuesta) => respuesta.data));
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

