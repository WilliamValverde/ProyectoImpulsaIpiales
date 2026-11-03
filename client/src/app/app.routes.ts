import { Routes } from '@angular/router';

import { CategoriasPageComponent } from './features/catalog/pages/categorias-page/categorias-page';
import { RegistroPageComponent } from './features/auth/pages/registro-page/registro-page';
import { LoginPageComponent } from './features/auth/pages/login-page/login-page';
import { PanelPageComponent } from './features/dashboard/pages/panel-page/panel-page';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
    {
        path: '',
        component: CategoriasPageComponent,
    },
    {
        path: 'registro',
        component: RegistroPageComponent,
    },
    {
        path: 'login',
        component: LoginPageComponent,
    },
    {
        path: 'panel',
        component: PanelPageComponent,
        canActivate: [authGuard],
    },
    {
        path: '**',
        redirectTo: '',
    },
];
