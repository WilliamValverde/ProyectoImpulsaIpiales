import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CrearPublicacionDto, Publicacion } from '../models/publicacion.model';

@Injectable({
    providedIn: 'root',
})
export class PublicacionesService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/publicaciones`;

    /**
     * Registra un nuevo producto o servicio para el emprendimiento del usuario (HU-05).
     * El backend responde 201 Created al crear correctamente.
     */
    crear(dto: CrearPublicacionDto): Observable<{ message: string; data: Publicacion }> {
        return this.http.post<{ message: string; data: Publicacion }>(this.baseUrl, dto);
    }

    /**
     * Obtiene el listado de publicaciones del emprendimiento del usuario autenticado.
     */
    listarMisPublicaciones(): Observable<{ data: Publicacion[] }> {
        return this.http.get<{ data: Publicacion[] }>(`${this.baseUrl}/mis-publicaciones`);
    }
}

