// Poreklo recepta (odgovor GET/PUT /api/recipes/{id}/origin). Sva polja su opciona.
export interface RecipeOrigin {
  recipeId: number;
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

// Ono što autor šalje; prazna polja znače da taj deo porekla nije naveden.
export interface RecipeOriginInput {
  country: string;
  region: string;
  city: string;
}
