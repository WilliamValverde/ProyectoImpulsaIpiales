import { Routes } from '@angular/router';

import { CategoriasPageComponent } from './features/catalog/pages/categorias-page/categorias-page';
import { RegistroPageComponent } from './features/auth/pages/registro-page/registro-page';
import { LoginPageComponent } from './features/auth/pages/login-page/login-page';
import { PanelPageComponent } from './features/dashboard/pages/panel-page/panel-page';
import { BandejaModeracionPageComponent } from './features/moderacion/pages/bandeja-moderacion-page/bandeja-moderacion-page';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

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
        path: 'moderacion',
        component: BandejaModeracionPageComponent,
        canActivate: [authGuard, adminGuard],
    },
    {
        path: '**',
        redirectTo: '',
    },
];
