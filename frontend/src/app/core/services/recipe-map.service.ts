import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MapMode, MapRecipe } from '../../shared/models/map-recipe.model';

const API_URL = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class RecipeMapService {
  private readonly http = inject(HttpClient);

  getRecipes(mode: MapMode): Observable<MapRecipe[]> {
    return this.http.get<MapRecipe[]>(`${API_URL}/map/recipes`, {
      params: { mode },
      headers: this.authHeaders(),
    });
  }

  // JWT koji čuva prijava. Bez tokena se šalje zahtev bez zaglavlja.
  private authHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('auth_token');
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
