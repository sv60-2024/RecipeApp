import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { RecipeOrigin, RecipeOriginInput } from '../../shared/models/recipe-origin.model';

const API_URL = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class RecipeOriginService {
  private readonly http = inject(HttpClient);

  get(recipeId: number): Observable<RecipeOrigin> {
    return this.http.get<RecipeOrigin>(`${API_URL}/recipes/${recipeId}/origin`, {
      headers: this.authHeaders(),
    });
  }

  // Backend sam pronalazi koordinate i čuva ih uz recept; prazna polja uklanjaju poreklo.
  set(recipeId: number, input: RecipeOriginInput): Observable<RecipeOrigin> {
    return this.http.put<RecipeOrigin>(`${API_URL}/recipes/${recipeId}/origin`, input, {
      headers: this.authHeaders(),
    });
  }

  // JWT koji čuva prijava. Bez tokena se šalje zahtev bez zaglavlja.
  private authHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('auth_token');
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
