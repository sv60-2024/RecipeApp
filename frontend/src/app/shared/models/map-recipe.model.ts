// Način prikaza na mapi: po poreklu koje je naveo autor ili po regionu iz kog je autor.
export type MapMode = 'origin' | 'author-region';

// Jedan marker na mapi recepata (odgovor GET /api/map/recipes).
export interface MapRecipe {
  recipeId: number;
  name: string;
  author: string;
  location: string;
  latitude: number;
  longitude: number;
  averageRating: number | null;
  ratingCount: number;
}
