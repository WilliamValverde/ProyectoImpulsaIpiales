import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { LucideArrowRight, LucideSearch, LucideStore } from '@lucide/angular';

import { ImagenNegocioComponent } from '../../../../shared/ui/imagen-negocio/imagen-negocio';

import { EmprendimientoPublico } from '../../models/emprendimiento-publico.model';
import { Categoria } from '../../models/categoria.model';
import { EmprendimientosApiService } from '../../data-access/emprendimientos-api.service';
import { CategoriasApiService } from '../../data-access/categorias-api.service';

@Component({
  selector: 'app-catalogo-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, LucideArrowRight, LucideSearch, LucideStore, ImagenNegocioComponent],
  templateUrl: './catalogo-page.html',
  styleUrl: './catalogo-page.css',
})
export class CatalogoPageComponent implements OnInit {
  private readonly emprendimientosApi = inject(EmprendimientosApiService);
  private readonly categoriasApi = inject(CategoriasApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly emprendimientos = signal<EmprendimientoPublico[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal<boolean>(true);
  readonly error = signal<string | null>(null);

  readonly busquedaControl = new FormControl<string>('', { nonNullable: true });
  readonly categoriaControl = new FormControl<string>('', { nonNullable: true });

  readonly tieneFiltrosActivos = computed(() => {
    return this.busquedaControl.value.trim().length > 0 || this.categoriaControl.value !== '';
  });

  ngOnInit(): void {
    // HU-19: preselecciona la categoría enviada desde el inicio (/catalogo?categoria=1)
    const categoriaParam = Number(this.route.snapshot.queryParamMap.get('categoria'));
    if (Number.isInteger(categoriaParam) && categoriaParam > 0) {
      this.categoriaControl.setValue(String(categoriaParam), { emitEvent: false });
    }

    this.cargarCategorias();
    this.configurarSuscripcionesFiltros();
    this.cargarEmprendimientos();
  }

  cargarCategorias(): void {
    this.categoriasApi.getCategoriasEmprendimientos().subscribe({
      next: (datos) => {
        this.categorias.set(datos);
      },
      error: (err) => {
        console.error('Error al cargar categorías de emprendimientos:', err);
      },
    });
  }

  private configurarSuscripcionesFiltros(): void {
    this.busquedaControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.cargarEmprendimientos();
      });

    this.categoriaControl.valueChanges
      .pipe(
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.cargarEmprendimientos();
      });
  }

  cargarEmprendimientos(): void {
    this.cargando.set(true);
    this.error.set(null);

    const q = this.busquedaControl.value.trim();
    const catVal = this.categoriaControl.value;
    const categoriaId = catVal ? Number(catVal) : undefined;

    this.emprendimientosApi
      .getEmprendimientos(q, categoriaId)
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

  limpiarFiltros(): void {
    this.busquedaControl.setValue('');
    this.categoriaControl.setValue('');
  }
}
