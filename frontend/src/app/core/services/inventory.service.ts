import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { IngredientAmount } from '../../shared/models/ingredient.model';
import { HomeSessionService } from './home-session.service';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  getAvailableIngredients() {
    return this.http.get<IngredientAmount[]>('http://localhost:8080/api/home/inventory', {
      headers: this.session.headers(),
    });
  }
}
