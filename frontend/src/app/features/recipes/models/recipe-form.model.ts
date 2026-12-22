import { RecipeStep } from '../../../shared/models/recipe-step.model';

export interface RecipeCategoryOption {
  id: number;
  name: string;
}

export interface RecipeIngredientOption {
  id: number;
  name: string;
  unit: string;
  branded?: boolean;
  allergens?: string[];
}

export interface RecipeIngredientInput {
  ingredientId: number | null;
  quantity: number | null;
  unit: string;
}

export interface RecipeMediaInput {
  mainPhoto: File | null;
  additionalPhotos: File[];
  videoFile: File | null;
  videoUrl: string;
}

export interface RecipeFormData {
  title: string;
  description: string;
  mealTypeId: number | null;
  dishTypeId: number | null;
  dietTypeId: number | null;
  servings: number;
  totalPreparationMinutes: number | null;
  story: string;
  originCountry: string;
  originRegion: string;
  originCity: string;
  ingredients: RecipeIngredientInput[];
  steps: RecipeStep[];
  media: RecipeMediaInput;
}

export interface RecipeFormCatalogs {
  mealTypes: RecipeCategoryOption[];
  dishTypes: RecipeCategoryOption[];
  dietTypes: RecipeCategoryOption[];
  ingredients: RecipeIngredientOption[];
}

export function createEmptyRecipeMedia(): RecipeMediaInput {
  return {
    mainPhoto: null,
    additionalPhotos: [],
    videoFile: null,
    videoUrl: ''
  };
}

export function createEmptyRecipeForm(): RecipeFormData {
  return {
    title: '',
    description: '',
    mealTypeId: null,
    dishTypeId: null,
    dietTypeId: null,
    servings: 1,
    totalPreparationMinutes: null,
    story: '',
    originCountry: '',
    originRegion: '',
    originCity: '',
    ingredients: [],
    steps: [],
    media: createEmptyRecipeMedia()
  };
}