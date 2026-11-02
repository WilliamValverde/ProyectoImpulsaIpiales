import { Routes } from '@angular/router';
import { CategoriasPageComponent } from './features/catalog/pages/categorias-page/categorias-page';
import { RegistroPageComponent } from './features/auth/pages/registro-page/registro-page';

export const routes: Routes = [
    {
    path: '',
    component: CategoriasPageComponent,
    },
    {
    path: 'registro',
    component: RegistroPageComponent,
    },
];
