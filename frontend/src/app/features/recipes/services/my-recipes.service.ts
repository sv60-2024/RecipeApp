import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';

import { HomeSessionService } from '../../../core/services/home-session.service';
import { RecipeService } from '../../../core/services/recipe.service';
import { RecipeSummary } from '../../../shared/models/recipe.model';

export interface RecipeIngredientRequest {
  ingredientId: number;
  quantity: number;
  unit: 'G' | 'KG' | 'ML' | 'L' | 'PIECE';
}

export interface RecipeUpdateRequest {
  name: string;
  description: string;
  preparationMinutes: number;
  servings: number;
  ingredients: RecipeIngredientRequest[];
}

@Injectable({
  providedIn: 'root'
})
export class MyRecipesService {

  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  private readonly recipes = inject(RecipeService);

  private readonly apiUrl = 'http://localhost:8080/api/recipes';

  getCurrentUsername(): string | null {
    return this.session.username;
  }

  getVisibleOwnRecipes(): Observable<RecipeSummary[]> {
    return this.recipes.getHomeRecipes('latest').pipe(
      map(response => {
        const username = this.getCurrentUsername();

        if (!username) {
          return [];
        }

        return response.recipes
          .map(item => item.recipe)
          .filter(recipe => recipe.author === username);
      })
    );
  }

  getRecipe(id: number): Observable<RecipeSummary> {
    return this.http.get<RecipeSummary>(
      `${this.apiUrl}/${id}`,
      {
        headers: this.session.headers()
      }
    );
  }

  updateRecipe(
    id: number,
    request: RecipeUpdateRequest
  ): Observable<RecipeSummary> {
    return this.http.put<RecipeSummary>(
      `${this.apiUrl}/${id}`,
      request,
      {
        headers: this.session.headers()
      }
    );
  }

  deleteRecipe(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`,
      {
        headers: this.session.headers()
      }
    );
  }

  isOwner(recipe: RecipeSummary): boolean {
    const username = this.getCurrentUsername();

    return username !== null && recipe.author === username;
  }
}