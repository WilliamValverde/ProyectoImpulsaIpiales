import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
    ActualizarPublicacionDto,
    CrearPublicacionDto,
    Publicacion,
} from '../models/publicacion.model';
import { construirFormData } from '../../../shared/utils/form-data';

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
    crear(dto: CrearPublicacionDto, imagen?: File | null): Observable<{ message: string; data: Publicacion }> {
        return this.http.post<{ message: string; data: Publicacion }>(this.baseUrl, construirFormData(dto, imagen));
    }

    /**
     * Obtiene el listado de publicaciones del emprendimiento del usuario autenticado.
     */
    listarMisPublicaciones(): Observable<{ data: Publicacion[] }> {
        return this.http.get<{ data: Publicacion[] }>(`${this.baseUrl}/mis-publicaciones`);
    }

    /**
     * Actualiza un producto o servicio propio; fuerza re-moderación (HU-06).
     * El backend responde 200 OK con los datos actualizados.
     */
    actualizar(id: number, dto: ActualizarPublicacionDto, imagen?: File | null): Observable<{ message: string; data: Publicacion }> {
        return this.http.put<{ message: string; data: Publicacion }>(`${this.baseUrl}/${id}`, construirFormData(dto, imagen));
    }

    /**
     * Retira (soft delete) una publicación propia sin eliminarla físicamente (HU-07).
     * El backend responde 200 OK con mensaje de confirmación.
     */
    retirar(id: number): Observable<{ message: string }> {
        return this.http.patch<{ message: string }>(`${this.baseUrl}/${id}/retirar`, {});
    }
}

