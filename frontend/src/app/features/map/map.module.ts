import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

import { MapRoutingModule } from './map-routing.module';
import { RecipeMap } from './map.component';

@NgModule({
  declarations: [RecipeMap],
  imports: [CommonModule, MapRoutingModule],
})
export class MapModule {}
