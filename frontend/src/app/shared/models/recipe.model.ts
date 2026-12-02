import { IngredientAmount } from './ingredient.model';

export type RecipeView = 'popular' | 'latest' | 'cookable';
export interface RecipeSummary {
  id: number;
  name: string;
  description: string;
  author: string;
  preparationMinutes: number;
  servings: number;
  publishedAt: string;
  ingredients: IngredientAmount[];
}
export interface HomeRecipe {
  recipe: RecipeSummary;
  averageRating: number | null;
  ratingCount: number;
}
export interface HomePageResponse {
  recipes: HomeRecipe[];
  ratingMonth: string | null;
}
