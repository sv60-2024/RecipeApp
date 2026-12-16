import { NgModule, inject } from '@angular/core';
import { Router, RouterModule, Routes } from '@angular/router';
import { Profile } from './profile.component';
import { HomeSessionService } from '../../core/services/home-session.service';

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: Profile
  },
  {
    path: 'change-password',
    canActivate: [
      () => !!inject(HomeSessionService).token ||
        inject(Router).createUrlTree(['/login'])
    ],
    loadComponent: () =>
      import('../change-password/change-password.component')
        .then(m => m.ChangePasswordComponent)
  },
  {
    path: ':username',
    component: Profile
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProfileRoutingModule {}