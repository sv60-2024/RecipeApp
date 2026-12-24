import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  HomePageResponse,
  RecipeView
} from '../../shared/models/recipe.model';

import { HomeSessionService } from './home-session.service';

export type RecipeQuantityUnit = 'G' | 'KG' | 'ML' | 'L' | 'PIECE';

export interface CatalogItemResponse {
  id: number;
  name: string;
  description: string | null;
}

export interface IngredientCatalogResponse {
  id: number;
  name: string;
  category: string | null;
  unit: RecipeQuantityUnit | null;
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
  unit: RecipeQuantityUnit;
}

export interface RecipeStepRequest {
  stepOrder: number;
  title: string;
  description: string;
  preparationType: string;
  durationMinutes: number | null;
}

export interface RecipeStepResponse {
  id: number;
  stepOrder: number;
  title: string;
  description: string;
  preparationType: string;
  durationMinutes: number | null;
}

export interface CreateRecipeRequest {
  name: string;
  description: string;
  preparationMinutes: number;
  servings: number;
  ingredients: CreateRecipeIngredientRequest[];

  steps?: RecipeStepRequest[];

  mealTypeId?: number | null;
  dishTypeId?: number | null;
  dietTypeId?: number | null;

  originCountry?: string | null;
  originRegion?: string | null;
  originCity?: string | null;

  story?: string | null;

  originalRecipeId?: number | null;
  modificationExplanation?: string | null;
}

export interface CreatedRecipeResponse {
  id: number;
  name: string;
  description: string;
  author: string;
  preparationMinutes: number;
  servings: number;
  publishedAt: string;

  ingredients: {
    ingredientId: number;
    ingredientName: string;
    quantity: number;
    unit: string;
  }[];

  steps?: RecipeStepResponse[];

  mealTypeId?: number | null;
  dishTypeId?: number | null;
  dietTypeId?: number | null;

  originCountry?: string | null;
  originRegion?: string | null;
  originCity?: string | null;

  story?: string | null;

  originalRecipeId?: number | null;
  originalRecipeName?: string | null;
  modificationExplanation?: string | null;
}

export interface RecipePhotoResponse {
  id: number;
  recipeId: number;
  recipeStepId: number | null;
  originalFileName: string | null;
  contentType: string;
  fileSize: number;
  mainPhoto: boolean;
  url: string;
}

export interface RecipeRatingSummary {
  averageRating: number | null;
  ratingCount: number;
  userRating: number | null;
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

  getRecipeRating(recipeId: number) {
    return this.http.get<RecipeRatingSummary>(`${this.api}/recipes/${recipeId}/rating`, {
      headers: this.session.headers()
    });
  }

  saveRecipeRating(recipeId: number, value: number) {
    return this.http.put<RecipeRatingSummary>(`${this.api}/recipes/${recipeId}/rating`, { value }, {
      headers: this.session.headers()
    });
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

  updateRecipe(id: number, request: CreateRecipeRequest) {
    return this.http.put<CreatedRecipeResponse>(
      `${this.api}/recipes/${id}`,
      request,
      {
        headers: this.session.headers()
      }
    );
  }

  deleteRecipe(id: number) {
    return this.http.delete<void>(
      `${this.api}/recipes/${id}`,
      {
        headers: this.session.headers()
      }
    );
  }

  uploadRecipePhoto(
    recipeId: number,
    file: File,
    mainPhoto = false
  ) {
    const formData = new FormData();

    formData.append('file', file);
    formData.append('mainPhoto', String(mainPhoto));

    return this.http.post<RecipePhotoResponse>(
      `${this.api}/recipes/${recipeId}/photos`,
      formData,
      {
        headers: this.session.headers()
      }
    );
  }

  uploadStepPhoto(
    recipeId: number,
    stepId: number,
    file: File
  ) {
    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<RecipePhotoResponse>(
      `${this.api}/recipes/${recipeId}/steps/${stepId}/photos`,
      formData,
      {
        headers: this.session.headers()
      }
    );
  }

  getRecipePhotos(recipeId: number) {
    return this.http.get<RecipePhotoResponse[]>(
      `${this.api}/recipes/${recipeId}/photos`,
      {
        headers: this.session.headers()
      }
    );
  }

  getStepPhotos(recipeId: number, stepId: number) {
    return this.http.get<RecipePhotoResponse[]>(
      `${this.api}/recipes/${recipeId}/steps/${stepId}/photos`,
      {
        headers: this.session.headers()
      }
    );
  }

  getPhotoUrl(recipeId: number, photoId: number): string {
    return `${this.api}/recipes/${recipeId}/photos/${photoId}/file`;
  }
}
