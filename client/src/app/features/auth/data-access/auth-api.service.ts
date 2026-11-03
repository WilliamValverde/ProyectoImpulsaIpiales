import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { RegistroRequest, RegistroResponse } from '../models/registro.model';
import {
    LoginRequest,
    LoginResponse,
    PerfilResponse,
    LogoutResponse,
} from '../models/auth.model';

@Injectable({
    providedIn: 'root',
})
export class AuthApiService {
    private readonly http = inject(HttpClient);

    registrar(datos: RegistroRequest): Observable<RegistroResponse> {
        return this.http.post<RegistroResponse>(
            `${environment.apiUrl}/auth/registro`,
            datos
        );
    }

    login(credenciales: LoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(
            `${environment.apiUrl}/auth/login`,
            credenciales
        );
    }

    obtenerPerfil(): Observable<PerfilResponse> {
        return this.http.get<PerfilResponse>(
            `${environment.apiUrl}/auth/perfil`
        );
    }

    logout(): Observable<LogoutResponse> {
        return this.http.post<LogoutResponse>(
            `${environment.apiUrl}/auth/logout`,
            {}
        );
    }
}
