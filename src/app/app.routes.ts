import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Unwritten Co. | Digital products, assisted by AI.',
    loadComponent: () =>
      import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'about',
    title: 'About | Unwritten Co.',
    loadComponent: () =>
      import('./pages/about/about.component').then((m) => m.AboutComponent),
  },
  {
    path: 'privacy',
    title: 'Privacy | Unwritten Co.',
    loadComponent: () =>
      import('./pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
