import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  HomePageResponse,
  RecipeView
} from '../../shared/models/recipe.model';

import { HomeSessionService } from './home-session.service';

export interface CatalogItemResponse {
  id: number;
  name: string;
  description: string | null;
}

export interface IngredientCatalogResponse {
  id: number;
  name: string;
  category: string | null;
  unit: 'G' | 'KG' | 'ML' | 'L' | 'PIECE' | null;
  type: 'GENERIC' | 'BRANDED';
}

export interface IngredientAllergensResponse {
  ingredientId: number;
  ingredientName: string;
  allergens: CatalogItemResponse[];
}

export interface CreateRecipeIngredientRequest {
  ingredientId: number;
  quantity: number;
  unit: 'G' | 'KG' | 'ML' | 'L' | 'PIECE';
}

export interface CreateRecipeRequest {
  name: string;
  description: string;
  preparationMinutes: number;
  servings: number;
  ingredients: CreateRecipeIngredientRequest[];
}

export interface CreatedRecipeResponse {
  id: number;
  name: string;
  description: string;
  author: string;
  preparationMinutes: number;
  servings: number;
  publishedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class RecipeService {

  private readonly http = inject(HttpClient);

  private readonly session = inject(HomeSessionService);

  private readonly api = 'http://localhost:8080/api';

  getHomeRecipes(view: RecipeView) {
    return this.http.get<HomePageResponse>(
      `${this.api}/home/${view}`,
      {
        headers: view === 'cookable'
          ? this.session.headers()
          : {}
      }
    );
  }

  getCatalog(kind: string) {
    return this.http.get<CatalogItemResponse[]>(
      `${this.api}/catalogs/${kind}`,
      {
        headers: this.session.headers()
      }
    );
  }

  getIngredients(name = '') {
    return this.http.get<IngredientCatalogResponse[]>(
      `${this.api}/ingredients`,
      {
        headers: this.session.headers(),
        params: { name }
      }
    );
  }

  getIngredientAllergens(ingredientId: number) {
    return this.http.get<IngredientAllergensResponse>(
      `${this.api}/ingredients/${ingredientId}/allergens`,
      {
        headers: this.session.headers()
      }
    );
  }

  createRecipe(request: CreateRecipeRequest) {
    return this.http.post<CreatedRecipeResponse>(
      `${this.api}/recipes`,
      request,
      {
        headers: this.session.headers()
      }
    );
  }

  getRecipe(id: number) {
    return this.http.get<CreatedRecipeResponse>(
      `${this.api}/recipes/${id}`,
      {
        headers: this.session.headers()
      }
    );
  }
}