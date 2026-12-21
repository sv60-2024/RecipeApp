import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { HomeSessionService } from '../../core/services/home-session.service';
import { RecipeSummary } from '../../shared/models/recipe.model';

@Injectable({
  providedIn: 'root'
})
export class ProfileRecipeService {

  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);

  private readonly apiUrl = 'http://localhost:8080/api/recipes';

  getRecipesByAuthor(username: string): Observable<RecipeSummary[]> {
    return this.http.get<RecipeSummary[]>(
      `${this.apiUrl}/author/${encodeURIComponent(username)}`,
      {
        headers: this.session.headers()
      }
    );
  }

  getMyRecipes(): Observable<RecipeSummary[]> {
    const username = this.session.username;

    if (!username) {
      throw new Error('User is not authenticated.');
    }

    return this.getRecipesByAuthor(username);
  }
}