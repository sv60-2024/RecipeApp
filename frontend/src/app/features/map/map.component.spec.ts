import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { RecipeMapService } from '../../core/services/recipe-map.service';
import { RecipeOriginDialog } from '../../shared/components/recipe-origin-dialog/recipe-origin-dialog.component';
import { MapRecipe } from '../../shared/models/map-recipe.model';
import { RecipeMap } from './map.component';
import { MapModule } from './map.module';

const recipe = (
  recipeId: number,
  name: string,
  latitude: number,
  longitude: number,
): MapRecipe => ({
  recipeId,
  name,
  author: 'marko',
  location: 'Novi Sad',
  latitude,
  longitude,
  averageRating: null,
  ratingCount: 0,
});

describe('RecipeMap', () => {
  let fixture: ComponentFixture<RecipeMap>;
  const getRecipes = vi.fn();

  const page = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    getRecipes.mockReset();
    getRecipes.mockReturnValue(
      of([
        recipe(1, 'Gibanica', 45.25, 19.84),
        recipe(2, 'Sarma', 45.25, 19.84),
        recipe(3, 'Rižoto', 45.46, 9.19),
      ]),
    );
    TestBed.configureTestingModule({
      imports: [MapModule],
      providers: [{ provide: RecipeMapService, useValue: { getRecipes } }],
    });
    fixture = TestBed.createComponent(RecipeMap);
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('should create a Leaflet map and load recipes by origin', () => {
    expect(page().querySelector('.map.leaflet-container')).not.toBeNull();
    expect(getRecipes).toHaveBeenCalledWith('origin');
  });

  it('should show one marker per place with the number of recipes', () => {
    const markers = Array.from(page().querySelectorAll('.recipe-marker'));
    expect(markers.map((marker) => marker.textContent)).toEqual(['2', '1']);
  });

  it('should list the recipes of a place in its popup', () => {
    (page().querySelector('.recipe-marker') as HTMLElement).click();
    const popup = page().querySelector('.recipe-popup')?.textContent;
    expect(popup).toContain('Gibanica');
    expect(popup).toContain('Sarma');
  });

  it('should load recipes by author region when the toggle changes', async () => {
    const toggle = Array.from(page().querySelectorAll('mat-button-toggle button')).find((button) =>
      button.textContent?.includes('Region autora'),
    ) as HTMLElement;
    toggle.click();
    await fixture.whenStable();
    expect(getRecipes).toHaveBeenLastCalledWith('author-region');
  });

  it('should explain that the location is not an official origin', () => {
    expect(page().querySelector('.note')?.textContent).toContain('nije');
  });

  it('should show a message when recipes cannot be loaded', async () => {
    getRecipes.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    const toggle = page().querySelectorAll('mat-button-toggle button')[1] as HTMLElement;
    toggle.click();
    await fixture.whenStable();
    expect(page().querySelector('.message')?.textContent).toContain('nisu učitani');
    expect(page().querySelectorAll('.recipe-marker').length).toBe(0);
  });

  it('should let the author open the origin form for own recipes only', () => {
    // Token sa korisnikom "marko" (polje sub), kao posle prijave.
    sessionStorage.setItem('auth_token', `x.${btoa(JSON.stringify({ sub: 'marko' }))}.y`);
    const open = vi
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({ afterClosed: () => of(undefined) } as never);
    getRecipes.mockReturnValue(
      of([
        recipe(1, 'Gibanica', 45.25, 19.84),
        { ...recipe(2, 'Sarma', 45.25, 19.84), author: 'ana' },
      ]),
    );
    (page().querySelectorAll('mat-button-toggle button')[1] as HTMLElement).click();
    (page().querySelector('.recipe-marker') as HTMLElement).click();

    const buttons = page().querySelectorAll('.recipe-popup .origin-button');
    expect(buttons.length).toBe(1);
    (buttons[0] as HTMLElement).click();
    expect(open).toHaveBeenCalledWith(RecipeOriginDialog, {
      data: { recipeId: 1, recipeName: 'Gibanica' },
      width: '480px',
    });
    sessionStorage.removeItem('auth_token');
  });
});
