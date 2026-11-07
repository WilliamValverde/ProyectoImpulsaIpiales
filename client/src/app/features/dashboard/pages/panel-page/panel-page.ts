import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../../core/auth/auth.service';
import { MfaConfiguracionData } from '../../../auth/models/auth.model';
import {
    PoliticaPublicacion,
    PoliticasService,
} from '../../data-access/politicas.service';

@Component({
    selector: 'app-panel-page',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './panel-page.html',
    styleUrl: './panel-page.css',
})
export class PanelPageComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly politicasService = inject(PoliticasService);
    readonly authService = inject(AuthService);

    readonly cerrandoSesion = signal(false);
    readonly usuario = this.authService.usuario;

    // Estados para aceptación de políticas de publicación (HU-14)
    // El administrador no está sujeto a políticas de publicación
    readonly cargandoPolitica = signal(this.authService.usuario()?.rol !== 'administrador');
    readonly politicaAceptada = signal(this.authService.usuario()?.rol === 'administrador');
    readonly politicaVigente = signal<PoliticaPublicacion | null>(null);
    readonly aceptandoPolitica = signal(false);
    readonly errorPolitica = signal<string | null>(null);

    // Estados para la gestión de MFA (HU-13)
    readonly configurandoMfa = signal(false);
    readonly desactivandoMfa = signal(false);
    readonly cargandoMfa = signal(false);
    readonly datosConfigMfa = signal<MfaConfiguracionData | null>(null);
    readonly mensajeExitoMfa = signal<string | null>(null);
    readonly errorMfa = signal<string | null>(null);
    readonly codigoCopiado = signal(false);

    readonly formActivar = this.fb.nonNullable.group({
        codigo: ['', [Validators.required]],
    });

    readonly formDesactivar = this.fb.nonNullable.group({
        password: ['', [Validators.required]],
        codigo: ['', [Validators.required]],
    });

    ngOnInit(): void {
        if (this.usuario()?.rol === 'administrador') {
            this.politicaAceptada.set(true);
            this.cargandoPolitica.set(false);
        } else {
            this.verificarEstadoPolitica();
        }

        this.authService.obtenerPerfil().subscribe({
            next: (res) => {
                if (res?.data?.rol === 'administrador') {
                    this.politicaAceptada.set(true);
                    this.cargandoPolitica.set(false);
                } else if (!this.politicaAceptada()) {
                    this.verificarEstadoPolitica();
                }
            },
            error: (err) => {
                if (err?.status === 401 || err?.status === 403) {
                    this.authService.limpiarSesion();
                }
            },
        });
    }

    verificarEstadoPolitica(): void {
        // HU-14 aplica exclusivamente a emprendedores que gestionan contenido
        if (this.usuario()?.rol === 'administrador') {
            this.politicaAceptada.set(true);
            this.cargandoPolitica.set(false);
            return;
        }

        this.cargandoPolitica.set(true);
        this.errorPolitica.set(null);

        this.politicasService.obtenerEstadoAceptacion().subscribe({
            next: (res) => {
                if (res.data.aceptada) {
                    this.politicaAceptada.set(true);
                    this.cargandoPolitica.set(false);
                    return;
                }

                this.politicaAceptada.set(false);
                this.cargarPoliticaVigente();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoPolitica.set(false);
                this.errorPolitica.set(
                    err.error?.message ??
                    'No fue posible verificar el estado de aceptación de las políticas.'
                );
            },
        });
    }

    private cargarPoliticaVigente(): void {
        this.politicasService.obtenerVigente().subscribe({
            next: (res) => {
                this.politicaVigente.set(res.data);
                this.cargandoPolitica.set(false);
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoPolitica.set(false);
                this.errorPolitica.set(
                    err.error?.message ??
                    'No fue posible obtener la política de publicación vigente.'
                );
            },
        });
    }

    aceptarPolitica(): void {
        const politica = this.politicaVigente();
        this.aceptandoPolitica.set(true);
        this.errorPolitica.set(null);

        this.politicasService.aceptarPolitica(politica?.id_politica).subscribe({
            next: () => {
                this.aceptandoPolitica.set(false);
                this.politicaAceptada.set(true);
            },
            error: (err: HttpErrorResponse) => {
                this.aceptandoPolitica.set(false);
                this.errorPolitica.set(
                    err.error?.message ??
                    'No fue posible registrar la aceptación de la política. Intente de nuevo.'
                );
            },
        });
    }

    cerrarSesion(): void {
        this.cerrandoSesion.set(true);
        this.authService.logout().subscribe();
    }

    iniciarConfiguracion(): void {
        this.limpiarMensajesMfa();
        this.cargandoMfa.set(true);

        this.authService.iniciarConfiguracionMfa().subscribe({
            next: (res) => {
                this.cargandoMfa.set(false);
                this.datosConfigMfa.set(res.data);
                this.configurandoMfa.set(true);
                this.formActivar.reset();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoMfa.set(false);
                this.errorMfa.set(
                    err.error?.message ??
                    'No fue posible iniciar la configuración de verificación en dos pasos.'
                );
            },
        });
    }

    cancelarConfiguracion(): void {
        this.configurandoMfa.set(false);
        this.datosConfigMfa.set(null);
        this.formActivar.reset();
        this.limpiarMensajesMfa();
    }

    confirmarActivacion(): void {
        if (this.formActivar.invalid) {
            this.formActivar.markAllAsTouched();
            return;
        }

        this.limpiarMensajesMfa();
        this.cargandoMfa.set(true);

        const { codigo } = this.formActivar.getRawValue();

        this.authService.activarMfa(codigo.trim()).subscribe({
            next: (res) => {
                this.cargandoMfa.set(false);
                this.configurandoMfa.set(false);
                this.datosConfigMfa.set(null);
                this.mensajeExitoMfa.set(res.message);
                this.authService.obtenerPerfil().subscribe();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoMfa.set(false);
                this.formActivar.reset();
                this.formActivar.markAsPristine();
                this.formActivar.markAsUntouched();
                this.errorMfa.set(
                    err.error?.message ??
                    'Código de verificación incorrecto o expirado. Inténtelo de nuevo.'
                );
            },
        });
    }

    abrirDesactivar(): void {
        this.limpiarMensajesMfa();
        this.formDesactivar.reset();
        this.desactivandoMfa.set(true);
    }

    cancelarDesactivar(): void {
        this.desactivandoMfa.set(false);
        this.formDesactivar.reset();
        this.limpiarMensajesMfa();
    }

    confirmarDesactivacion(): void {
        if (this.formDesactivar.invalid) {
            this.formDesactivar.markAllAsTouched();
            return;
        }

        this.limpiarMensajesMfa();
        this.cargandoMfa.set(true);

        const { password, codigo } = this.formDesactivar.getRawValue();

        this.authService.desactivarMfa(password, codigo.trim()).subscribe({
            next: (res) => {
                this.cargandoMfa.set(false);
                this.desactivandoMfa.set(false);
                this.formDesactivar.reset();
                this.mensajeExitoMfa.set(res.message);
                this.authService.obtenerPerfil().subscribe();
            },
            error: (err: HttpErrorResponse) => {
                this.cargandoMfa.set(false);
                this.errorMfa.set(
                    err.error?.message ??
                    'No fue posible desactivar la verificación en dos pasos. Verifique sus datos.'
                );
            },
        });
    }

    copiarTexto(texto: string): void {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(texto).then(() => {
                this.codigoCopiado.set(true);
                setTimeout(() => this.codigoCopiado.set(false), 2500);
            });
        }
    }

    private limpiarMensajesMfa(): void {
        this.mensajeExitoMfa.set(null);
        this.errorMfa.set(null);
    }
}
