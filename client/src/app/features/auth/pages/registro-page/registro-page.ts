import { Component, inject, signal } from '@angular/core';
import {
    AbstractControl,
    FormBuilder,
    ReactiveFormsModule,
    ValidationErrors,
    Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthApiService } from '../../data-access/auth-api.service';

function passwordSegura(control: AbstractControl): ValidationErrors | null {
    const valor = (control.value ?? '') as string;

    if (!valor) {
        return null;
    }

    return /[A-Za-z]/.test(valor) && /\d/.test(valor)
        ? null
        : { letraYNumero: true };
}

function passwordsCoinciden(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmar = group.get('confirmarPassword')?.value;

    return password === confirmar ? null : { noCoinciden: true };
}

@Component({
    selector: 'app-registro-page',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink],
    templateUrl: './registro-page.html',
    styleUrl: './registro-page.css',
})
export class RegistroPageComponent {
    private readonly fb = inject(FormBuilder);
    private readonly authApi = inject(AuthApiService);

    readonly enviando = signal(false);
    readonly errorServidor = signal<string | null>(null);
    readonly exito = signal<string | null>(null);

    readonly form = this.fb.nonNullable.group(
        {
            nombre: [
                '',
                [
                    Validators.required,
                    Validators.minLength(2),
                    Validators.maxLength(120),
                ],
            ],
            correo: [
                '',
                [
                    Validators.required,
                    Validators.email,
                    Validators.maxLength(254),
                ],
            ],
            password: [
                '',
                [
                    Validators.required,
                    Validators.minLength(8),
                    Validators.maxLength(72),
                    passwordSegura,
                ],
            ],
            confirmarPassword: ['', [Validators.required]],
        },
        { validators: passwordsCoinciden }
    );

    invalido(campo: 'nombre' | 'correo' | 'password' | 'confirmarPassword'): boolean {
        const control = this.form.controls[campo];
        return control.invalid && (control.touched || control.dirty);
    }

    get passwordsNoCoinciden(): boolean {
        const confirmar = this.form.controls.confirmarPassword;
        return (
            this.form.hasError('noCoinciden') &&
            (confirmar.touched || confirmar.dirty)
        );
    }

    enviar(): void {
        this.errorServidor.set(null);
        this.exito.set(null);

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const { nombre, correo, password } = this.form.getRawValue();

        this.enviando.set(true);

        this.authApi
            .registrar({ nombre: nombre.trim(), correo: correo.trim(), password })
            .pipe(finalize(() => this.enviando.set(false)))
            .subscribe({
                next: (respuesta) => {
                    this.exito.set(respuesta.message);
                    this.form.reset();
                },
                error: (error: HttpErrorResponse) => {
                    this.errorServidor.set(
                        error.error?.message ??
                            'No fue posible crear la cuenta. Inténtalo de nuevo.'
                    );
                    this.form.reset();
                },
            });
    }
}
