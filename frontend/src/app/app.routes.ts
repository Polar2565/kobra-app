import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
    title: 'Kobra — Cobranza y acceso en tiempo real',
  },
  {
    path: 'mi-acceso/:token',
    loadComponent: () =>
      import('./pages/mi-acceso/mi-acceso.component').then((m) => m.MiAccesoComponent),
    title: 'Kobra — Pase digital',
  },
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        title: 'Kobra — Resumen',
      },
      {
        path: 'clientes',
        loadComponent: () =>
          import('./pages/clientes/clientes.component').then((m) => m.ClientesComponent),
        title: 'Kobra — Clientes y cortes',
      },
      {
        path: 'bitacora',
        loadComponent: () =>
          import('./pages/bitacora/bitacora.component').then((m) => m.BitacoraComponent),
        title: 'Kobra — Bitácora de auditoría',
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
