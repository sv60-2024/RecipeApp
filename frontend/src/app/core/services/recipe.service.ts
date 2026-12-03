import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HomePageResponse, RecipeView } from '../../shared/models/recipe.model';
import { HomeSessionService } from './home-session.service';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  getHomeRecipes(view: RecipeView) {
    return this.http.get<HomePageResponse>(`http://localhost:8080/api/home/${view}`, {
      headers: view === 'cookable' ? this.session.headers() : {},
    });
  }
}
