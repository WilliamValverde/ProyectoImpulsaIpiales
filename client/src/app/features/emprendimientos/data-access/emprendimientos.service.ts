import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
    Emprendimiento,
    RegistrarEmprendimientoDto,
} from '../models/emprendimiento.model';

@Injectable({
    providedIn: 'root',
})
export class EmprendimientosService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/emprendimientos`;

    /**
     * Obtiene el emprendimiento del usuario autenticado.
     * El backend responde 200 si existe o 404 si aún no tiene uno.
     */
    obtenerMiPerfil(): Observable<{ data: Emprendimiento }> {
        return this.http.get<{ data: Emprendimiento }>(`${this.baseUrl}/mi-perfil`);
    }

    /**
     * Registra un nuevo emprendimiento para el usuario autenticado.
     * Responde 201 Created al crear correctamente.
     */
    registrar(dto: RegistrarEmprendimientoDto): Observable<{ message: string; data: { id: number; estado: string } }> {
        return this.http.post<{ message: string; data: { id: number; estado: string } }>(
            this.baseUrl,
            dto
        );
    }
}

