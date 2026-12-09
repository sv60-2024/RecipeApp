import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialogModule } from '@angular/material/dialog';

import { SharedModule } from '../../shared/shared.module';

import { MapRoutingModule } from './map-routing.module';
import { RecipeMap } from './map.component';

@NgModule({
  declarations: [RecipeMap],
  imports: [CommonModule, MatButtonToggleModule, MatDialogModule, SharedModule, MapRoutingModule],
})
export class MapModule {}
