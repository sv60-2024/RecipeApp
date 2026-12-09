import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { MapRecipe } from '../../shared/models/map-recipe.model';
import { RecipeMapService } from './recipe-map.service';

describe('RecipeMapService', () => {
  const api = 'http://localhost:8080/api';
  let service: RecipeMapService;
  let http: HttpTestingController;

  const milano: MapRecipe = {
    recipeId: 1,
    name: 'Rižoto',
    author: 'marko',
    location: 'Milano, Italija',
    latitude: 45.46,
    longitude: 9.19,
    averageRating: 4.5,
    ratingCount: 2,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RecipeMapService);
    http = TestBed.inject(HttpTestingController);
    sessionStorage.setItem('auth_token', 'test-token');
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('auth_token');
  });

  it('should load recipes by origin with the saved token', () => {
    let recipes: MapRecipe[] = [];
    service.getRecipes('origin').subscribe((result) => (recipes = result));

    const request = http.expectOne(`${api}/map/recipes?mode=origin`);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush([milano]);

    expect(recipes).toEqual([milano]);
  });

  it('should ask for recipes by author region', () => {
    service.getRecipes('author-region').subscribe();

    const request = http.expectOne(`${api}/map/recipes?mode=author-region`);
    expect(request.request.params.get('mode')).toBe('author-region');
    request.flush([]);
  });
});
