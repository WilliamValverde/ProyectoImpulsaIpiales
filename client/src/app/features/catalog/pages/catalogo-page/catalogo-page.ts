import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { EmprendimientoPublico } from '../../models/emprendimiento-publico.model';
import { EmprendimientosApiService } from '../../data-access/emprendimientos-api.service';

@Component({
  selector: 'app-catalogo-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './catalogo-page.html',
  styleUrl: './catalogo-page.css',
})
export class CatalogoPageComponent implements OnInit {
  private readonly emprendimientosApi = inject(EmprendimientosApiService);

  readonly emprendimientos = signal<EmprendimientoPublico[]>([]);
  readonly cargando = signal<boolean>(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarEmprendimientos();
  }

  cargarEmprendimientos(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.emprendimientosApi
      .obtenerEmprendimientosPublicados()
      .pipe(
        finalize(() => {
          this.cargando.set(false);
        })
      )
      .subscribe({
        next: (datos) => {
          this.emprendimientos.set(datos);
        },
        error: (err) => {
          console.error('Error al cargar emprendimientos:', err);
          this.error.set(
            'No fue posible cargar el catálogo de emprendimientos en este momento. Por favor, intenta nuevamente.'
          );
        },
      });
  }
}

