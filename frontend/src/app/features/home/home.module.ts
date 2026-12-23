import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { HomeRoutingModule } from './home-routing.module';
import { Home } from './home.component';
import { RecipeRatingsComponent } from '../../shared/components/recipe-ratings/recipe-ratings.component';

@NgModule({
  declarations: [Home],
  imports: [CommonModule, FormsModule, HomeRoutingModule, RecipeRatingsComponent],
})
export class HomeModule {}
