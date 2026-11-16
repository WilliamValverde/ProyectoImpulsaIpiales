import { Component, computed, input, linkedSignal } from '@angular/core';
import { LucidePackage, LucideStore, LucideWrench } from '@lucide/angular';

import { resolverImagenUrl } from '../../utils/imagen-url';

/**
 * Muestra la fotografía real de un negocio o publicación (object-fit: cover) o, si no
 * existe o falla la carga, un contenedor con degradado sutil e icono Lucide.
 * Ocupa el 100% del contenedor padre: el padre define el alto/forma.
 */
@Component({
  selector: 'app-imagen-negocio',
  standalone: true,
  imports: [LucideStore, LucidePackage, LucideWrench],
  template: `
    @if (src(); as s) {
      <img class="foto" [src]="s" [alt]="alt()" loading="lazy" (error)="fallo.set(true)" />
    } @else {
      <div class="respaldo" role="img" [attr.aria-label]="alt() || 'Sin imagen'">
        @switch (tipo()) {
          @case ('servicio') {
            <svg lucideWrench [size]="iconSize()" [strokeWidth]="1.5"></svg>
          }
          @case ('producto') {
            <svg lucidePackage [size]="iconSize()" [strokeWidth]="1.5"></svg>
          }
          @default {
            <svg lucideStore [size]="iconSize()" [strokeWidth]="1.5"></svg>
          }
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; width: 100%; height: 100%; overflow: hidden; }
    .foto { display: block; width: 100%; height: 100%; object-fit: cover; }
    .respaldo {
      display: flex; align-items: center; justify-content: center;
      width: 100%; height: 100%; min-height: 3rem;
      background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
      color: #60a5fa;
    }
  `,
})
export class ImagenNegocioComponent {
  readonly url = input<string | null | undefined>(null);
  readonly alt = input<string>('');
  readonly tipo = input<'negocio' | 'producto' | 'servicio'>('negocio');
  readonly iconSize = input<number>(40);

  // Se reinicia el estado de error cada vez que cambia la URL
  protected readonly fallo = linkedSignal<boolean>(() => {
    this.url();
    return false;
  });

  protected readonly src = computed(() => (this.fallo() ? null : resolverImagenUrl(this.url())));
}
