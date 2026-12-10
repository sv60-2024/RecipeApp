import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { IngredientAmount } from '../../shared/models/ingredient.model';
import { InventoryEntry, InventoryEntryRequest, InventoryIngredient } from '../../shared/models/inventory.model';
import { HomeSessionService } from './home-session.service';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  private readonly api = 'http://localhost:8080/api';

  getAvailableIngredients() {
    return this.http.get<IngredientAmount[]>(`${this.api}/home/inventory`, {
      headers: this.session.headers(),
    });
  }

  searchIngredients(name: string) {
    return this.http.get<InventoryIngredient[]>(`${this.api}/ingredients`, {
      headers: this.session.headers(), params: { name }
    });
  }

  listEntries() {
    return this.http.get<InventoryEntry[]>(`${this.api}/inventory`, { headers: this.session.headers() });
  }

  addEntry(entry: InventoryEntryRequest) {
    return this.http.post<InventoryEntry>(`${this.api}/inventory`, entry, { headers: this.session.headers() });
  }

  updateEntry(id: number, entry: InventoryEntryRequest) {
    return this.http.put<InventoryEntry>(`${this.api}/inventory/${id}`, entry, { headers: this.session.headers() });
  }

  deleteEntry(id: number) {
    return this.http.delete<void>(`${this.api}/inventory/${id}`, { headers: this.session.headers() });
  }
}
