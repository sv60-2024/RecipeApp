import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ADMIN_CATALOGS } from './admin-catalogs';
import { Admin } from './admin.component';
import { CatalogPage } from './catalog-page/catalog-page.component';
import { AdminUsersComponent } from './admin-users/admin-users.component';
import { AdminProposalsComponent } from './admin-proposals/admin-proposals.component';

const routes: Routes = [
  {
    path: '',
    component: Admin,
    children: [
      { path: '', redirectTo: ADMIN_CATALOGS[0].kind, pathMatch: 'full' },
      { path: 'users', component: AdminUsersComponent },
      {
        path: 'reports',
        loadComponent: () =>
          import('../reports/moderate-reports.component').then(m => m.ModerateReportsComponent),
      },
      { path: 'proposals', component: AdminProposalsComponent },
      ...ADMIN_CATALOGS.map((catalog) => ({
        path: catalog.kind,
        component: CatalogPage,
        data: { catalog },
      })),
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
