import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

import { AuthService } from './core/auth/auth.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  // Las vistas de autenticación usan diseño split-screen a pantalla completa
  readonly mostrarNavbar = computed(() => {
    const rutaBase = this.urlActual().split('?')[0].split('#')[0];
    return rutaBase !== '/login' && rutaBase !== '/registro';
  });

  cerrarSesion(): void {
    this.authService.logout().subscribe();
  }
}
