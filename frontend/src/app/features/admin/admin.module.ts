import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import { SharedModule } from '../../shared/shared.module';
import { AdminRoutingModule } from './admin-routing.module';
import { Admin } from './admin.component';
import { CatalogItemDialog } from './catalog-item-dialog/catalog-item-dialog.component';
import { CatalogPage } from './catalog-page/catalog-page.component';
import { AdminUsersComponent } from './admin-users/admin-users.component';
import { AdminProposalsComponent } from './admin-proposals/admin-proposals.component';
import { ProposalDecisionDialog } from './proposal-decision-dialog/proposal-decision-dialog.component';

@NgModule({
  declarations: [
    Admin,
    CatalogPage,
    CatalogItemDialog,
    AdminUsersComponent,
    AdminProposalsComponent,
    ProposalDecisionDialog
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AdminRoutingModule,
    MatTabsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    SharedModule,
  ],
})
export class AdminModule {}
