import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';

import { ConfirmDialog } from './components/confirm-dialog/confirm-dialog.component';
import { DataTable } from './components/data-table/data-table.component';
import { RecipeOriginDialog } from './components/recipe-origin-dialog/recipe-origin-dialog.component';

@NgModule({
  declarations: [DataTable, ConfirmDialog, RecipeOriginDialog],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
  ],
  exports: [DataTable, ConfirmDialog, RecipeOriginDialog],
})
export class SharedModule {}
