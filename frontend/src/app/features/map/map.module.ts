import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

import { MapRoutingModule } from './map-routing.module';
import { RecipeMap } from './map.component';

@NgModule({
  declarations: [RecipeMap],
  imports: [CommonModule, MatButtonToggleModule, MapRoutingModule],
})
export class MapModule {}
