import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RecipeMap } from './map.component';

const routes: Routes = [{ path: '', component: RecipeMap }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MapRoutingModule {}
