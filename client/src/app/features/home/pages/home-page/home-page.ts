import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight, LucideCircleCheck } from '@lucide/angular';
import { finalize } from 'rxjs';

import { AuthService } from '../../../../core/auth/auth.service';
import { CategoriasApiService } from '../../../catalog/data-access/categorias-api.service';
import { EmprendimientosApiService } from '../../../catalog/data-access/emprendimientos-api.service';
import { Categoria } from '../../../catalog/models/categoria.model';
import { EmprendimientoPublico } from '../../../catalog/models/emprendimiento-publico.model';
import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';

const MAX_DESTACADOS = 6;
const MAX_CARACTERES_DESCRIPCION = 120;

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, LucideArrowRight, LucideCircleCheck, ImagenNegocioComponent],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePageComponent implements OnInit {
  private readonly categoriasApi = inject(CategoriasApiService);
  private readonly emprendimientosApi = inject(EmprendimientosApiService);
  readonly authService = inject(AuthService);

  readonly usuario = this.authService.usuario;

  readonly categorias = signal<Categoria[]>([]);
  readonly cargandoCategorias = signal<boolean>(true);

  readonly destacados = signal<EmprendimientoPublico[]>([]);
  readonly cargandoDestacados = signal<boolean>(true);
  readonly errorDestacados = signal<string | null>(null);

  readonly anioActual = new Date().getFullYear();

  ngOnInit(): void {
    this.cargarCategorias();
    this.cargarDestacados();
  }

  cargarCategorias(): void {
    this.cargandoCategorias.set(true);
    this.categoriasApi
      .getCategoriasEmprendimientos()
      .pipe(finalize(() => this.cargandoCategorias.set(false)))
      .subscribe({
        next: (datos) => this.categorias.set(datos),
        error: () => this.categorias.set([]),
      });
  }

  cargarDestacados(): void {
    this.cargandoDestacados.set(true);
    this.errorDestacados.set(null);

    this.emprendimientosApi
      .getEmprendimientos()
      .pipe(finalize(() => this.cargandoDestacados.set(false)))
      .subscribe({
        next: (datos) => this.destacados.set(datos.slice(0, MAX_DESTACADOS)),
        error: () => {
          this.destacados.set([]);
          this.errorDestacados.set(
            'No fue posible cargar los emprendimientos en este momento.'
          );
        },
      });
  }

  resumir(texto: string | null | undefined): string {
    const limpio = (texto ?? '').trim();
    if (!limpio) {
      return 'Conoce la oferta de este negocio local de Ipiales.';
    }
    return limpio.length > MAX_CARACTERES_DESCRIPCION
      ? `${limpio.slice(0, MAX_CARACTERES_DESCRIPCION).trimEnd()}…`
      : limpio;
  }
}
