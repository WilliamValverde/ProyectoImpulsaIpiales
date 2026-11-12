import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { EmprendimientoPublico } from '../models/emprendimiento-publico.model';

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
}

