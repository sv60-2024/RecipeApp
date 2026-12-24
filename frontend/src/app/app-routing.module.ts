import { NgModule, inject } from '@angular/core';
import { Router, RouterModule, Routes } from '@angular/router';
import { adminGuard } from './core/auth/admin.guard';
import { HomeSessionService } from './core/services/home-session.service';

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'home'
  },
  {
    path: 'home',
    loadChildren: () =>
      import('./features/home/home.module').then(m => m.HomeModule)
  },
  {
    path: 'login',
    loadChildren: () =>
      import('./features/login/login.module').then(m => m.LoginModule)
  },
  {
    path: 'register',
    loadChildren: () =>
      import('./features/register/register.module').then(m => m.RegisterModule)
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/forgot-password/forgot-password.component')
        .then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/reset-password/reset-password.component')
        .then(m => m.ResetPasswordComponent)
  },
  {
    path: 'recipes/create',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/recipes/pages/create-recipe/create-recipe.component')
        .then(m => m.CreateRecipeComponent)
  },
  {
    path: 'recipes/mine',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/recipes/pages/my-recipes/my-recipes.component')
        .then(m => m.MyRecipesComponent)
  },
  {
    path: 'recipes/:id/edit',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/recipes/pages/edit-recipe/edit-recipe.component')
        .then(m => m.EditRecipeComponent)
  },
  {
    path: 'profile',
    loadChildren: () =>
      import('./features/profile/profile.module').then(m => m.ProfileModule)
  },
  {
    path: 'map',
    loadChildren: () =>
      import('./features/map/map.module').then(m => m.MapModule)
  },
  {
    path: 'inventory',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/inventory/inventory.component')
        .then(m => m.InventoryComponent)
  },
  {
    path: 'proposals',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/proposals/proposals.component')
        .then(m => m.ProposalsComponent)
  },
  {
    path: 'notifications',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/notifications/notifications.component')
        .then(m => m.NotificationsComponent)
  },
  {
    path: 'admin',
    canMatch: [adminGuard],
    loadChildren: () =>
      import('./features/admin/admin.module').then(m => m.AdminModule)
  },
  {
    path: 'reports',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('./features/reports/my-reports.component').then(m => m.MyReportsComponent)
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
