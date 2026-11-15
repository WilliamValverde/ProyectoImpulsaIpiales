import { Component, HostListener, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { LucideCircleCheck, LucideFlag } from '@lucide/angular';

import { ReportesApiService } from '../../data-access/reportes-api.service';
import { OPCIONES_MOTIVOS_REPORTE, CrearReporteDto } from '../../models/reporte.model';

@Component({
  selector: 'app-reporte-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideCircleCheck, LucideFlag],
  templateUrl: './reporte-modal.html',
  styleUrl: './reporte-modal.css',
})
export class ReporteModalComponent {
  private readonly reportesApi = inject(ReportesApiService);

  readonly isOpen = input<boolean>(false);
  readonly idEmprendimiento = input<number | undefined>(undefined);
  readonly idProducto = input<number | undefined>(undefined);
  readonly nombreObjetivo = input<string>('');
  readonly tipoObjetivo = input<'negocio' | 'producto' | 'servicio'>('negocio');

  readonly cerrar = output<void>();
  readonly reporteEnviado = output<void>();

  readonly opcionesMotivos = OPCIONES_MOTIVOS_REPORTE;

  readonly motivoControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly descripcionControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.maxLength(1500)],
  });

  readonly cargando = signal<boolean>(false);
  readonly enviado = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen() && !this.cargando()) {
      this.onCerrar();
    }
  }

  enviarReporte(): void {
    if (this.motivoControl.invalid) {
      this.motivoControl.markAsTouched();
      return;
    }

    const idEmp = this.idEmprendimiento();
    const idProd = this.idProducto();

    if (!idEmp && !idProd) {
      this.error.set('No se especificó el objetivo a reportar.');
      return;
    }

    const payload: CrearReporteDto = {
      motivo: this.motivoControl.value,
      descripcion: this.descripcionControl.value.trim() || undefined,
    };

    if (idEmp) {
      payload.id_emprendimiento = idEmp;
    } else if (idProd) {
      payload.id_producto = idProd;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.reportesApi
      .crearReporte(payload)
      .pipe(
        finalize(() => {
          this.cargando.set(false);
        })
      )
      .subscribe({
        next: () => {
          this.enviado.set(true);
          this.reporteEnviado.emit();
        },
        error: (err) => {
          console.error('Error al enviar reporte:', err);
          if (err.status === 429) {
            this.error.set(
              'Has alcanzado el límite de reportes permitidos por ahora. Por favor, inténtalo de nuevo más tarde.'
            );
          } else if (err.error?.message) {
            this.error.set(err.error.message);
          } else {
            this.error.set('Ocurrió un error al registrar el reporte. Por favor, intenta nuevamente.');
          }
        },
      });
  }

  onCerrar(): void {
    this.motivoControl.reset('');
    this.descripcionControl.reset('');
    this.error.set(null);
    this.enviado.set(false);
    this.cerrar.emit();
  }
}

