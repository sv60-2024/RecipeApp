import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { HomeRoutingModule } from './home-routing.module';
import { Home } from './home.component';

@NgModule({
  declarations: [Home],
  imports: [CommonModule, FormsModule, HomeRoutingModule],
})
export class HomeModule {}
