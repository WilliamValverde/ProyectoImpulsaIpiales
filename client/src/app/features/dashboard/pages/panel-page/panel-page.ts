import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AuthService } from '../../../../core/auth/auth.service';

@Component({
    selector: 'app-panel-page',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './panel-page.html',
    styleUrl: './panel-page.css',
})
export class PanelPageComponent implements OnInit {
    readonly authService = inject(AuthService);
    readonly cerrandoSesion = signal(false);
    readonly usuario = this.authService.usuario;

    ngOnInit(): void {
        // Consulta o verifica los datos más recientes del perfil desde la API protegida
        this.authService.obtenerPerfil().subscribe({
            error: (err) => {
                // Si la sesión expiró o fue rechazada por el backend, se redirige limpiando estado
                if (err?.status === 401 || err?.status === 403) {
                    this.authService.limpiarSesion();
                }
            },
        });
    }

    cerrarSesion(): void {
        this.cerrandoSesion.set(true);
        this.authService.logout().subscribe();
    }
}
