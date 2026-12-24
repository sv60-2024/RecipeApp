import { Component, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  forkJoin,
  map,
  of,
  startWith,
  switchMap
} from 'rxjs';

import { RecipeService } from '../../core/services/recipe.service';
import { InventoryService } from '../../core/services/inventory.service';
import { HomeSessionService } from '../../core/services/home-session.service';
import { IngredientAmount } from '../../shared/models/ingredient.model';
import { HomeRecipe, RecipeView } from '../../shared/models/recipe.model';

interface HomeState {
  status: 'loading' | 'ready' | 'error' | 'unauthorized';
  recipes: HomeRecipe[];
  inventory: IngredientAmount[];
  ratingMonth?: string | null;
  error?: string;
}

@Component({
  selector: 'app-home',
  standalone: false,
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class Home {
  private readonly recipes = inject(RecipeService);
  private readonly inventory = inject(InventoryService);
  private readonly session = inject(HomeSessionService);

  private readonly view$ = new BehaviorSubject<RecipeView>('popular');

  protected selectedView: RecipeView = 'popular';
  protected ratingRecipeId: number | null = null;

  protected get isSignedIn(): boolean {
    return !!this.session.token;
  }

  protected readonly views: { id: RecipeView; label: string }[] = [
    { id: 'popular', label: 'Popular' },
    { id: 'latest', label: 'Latest' },
    { id: 'cookable', label: 'Can cook' }
  ];

  protected readonly viewCopy = {
    popular: {
      title: 'Popular recipes',
      list: 'Popular recipes, highest rated first',
      empty: 'No recipes were rated in the previous month.'
    },
    latest: {
      title: 'Latest recipes',
      list: 'Latest recipes, newest first',
      empty: 'No published recipes are available yet.'
    },
    cookable: {
      title: 'Recipes you can cook',
      list: 'Recipes you can cook, newest first',
      empty: 'No recipes can be prepared with your available ingredients.'
    }
  };

  protected readonly state$ = combineLatest([
    this.view$,
    this.session.tokenChanges$
  ]).pipe(
    switchMap(([view, token]) => {

      if (view === 'cookable' && !token) {
        return of<HomeState>({
          status: 'unauthorized',
          recipes: [],
          inventory: []
        });
      }

      const request =
        view === 'cookable'
          ? forkJoin({
              page: this.recipes.getHomeRecipes(view),
              inventory: this.inventory.getAvailableIngredients()
            })
          : this.recipes.getHomeRecipes(view).pipe(
              map(page => ({
                page,
                inventory: [] as IngredientAmount[]
              }))
            );

      return request.pipe(
        map(({ page, inventory }): HomeState => ({
          status: 'ready',
          recipes: page.recipes,
          ratingMonth: page.ratingMonth,
          inventory
        })),

        startWith<HomeState>({
          status: 'loading',
          recipes: [],
          inventory: []
        }),

        catchError((error: HttpErrorResponse) =>
          of<HomeState>({
            status:
              (error.status === 401 || error.status === 403) &&
              view === 'cookable'
                ? 'unauthorized'
                : 'error',
            recipes: [],
            inventory: [],
            error:
              error.status === 403
                ? 'Your account cannot access these ingredients. Please activate your account.'
                : 'Recipes could not be loaded. Please try again.'
          })
        )
      );
    })
  );

  protected selectView(view: RecipeView): void {
    if (view === this.selectedView) {
      return;
    }

    this.selectedView = view;
    this.ratingRecipeId = null;
    this.view$.next(view);
  }

  protected toggleRating(recipeId: number): void {
    this.ratingRecipeId = this.ratingRecipeId === recipeId ? null : recipeId;
  }

  protected retry(): void {
    this.view$.next(this.selectedView);
  }
}
