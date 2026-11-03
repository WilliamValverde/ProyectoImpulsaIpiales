import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../../core/auth/auth.service';

@Component({
    selector: 'app-login-page',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink],
    templateUrl: './login-page.html',
    styleUrl: './login-page.css',
})
export class LoginPageComponent {
    private readonly fb = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    readonly cargando = signal(false);
    readonly errorServidor = signal<string | null>(null);
    readonly infoMfa = signal<string | null>(null);

    readonly form = this.fb.nonNullable.group({
        correo: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required]],
    });

    invalido(campo: 'correo' | 'password'): boolean {
        const control = this.form.controls[campo];
        return control.invalid && (control.touched || control.dirty);
    }

    enviar(): void {
        this.errorServidor.set(null);
        this.infoMfa.set(null);

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const { correo, password } = this.form.getRawValue();
        this.cargando.set(true);

        this.authService.login({ correo: correo.trim(), password }).subscribe({
            next: (respuesta) => {
                this.cargando.set(false);

                if (respuesta.data.requiereMfa) {
                    this.form.reset();
                    this.form.markAsPristine();
                    this.form.markAsUntouched();
                    this.infoMfa.set(
                        'Credenciales válidas. Esta cuenta tiene autenticación en dos pasos (MFA) habilitada; se requerirá el segundo factor en HU-13 para acceder a gestión.'
                    );
                    return;
                }

                this.router.navigate(['/panel']);
            },
            error: (error: HttpErrorResponse) => {
                this.cargando.set(false);

                // Regla de seguridad/UX obligatoria: vaciar completamente todos los campos y restablecer validaciones
                this.form.reset();
                this.form.markAsPristine();
                this.form.markAsUntouched();

                const mensaje =
                    error.error?.message ??
                    'No fue posible iniciar sesión. Verifique su conexión o intente nuevamente.';
                this.errorServidor.set(mensaje);
            },
        });
    }
}

