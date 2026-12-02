import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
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
  styleUrl: './home.component.css',
})
export class Home {
  private readonly destroyRef = inject(DestroyRef);
  private readonly recipes = inject(RecipeService);
  private readonly inventory = inject(InventoryService);
  protected readonly session = inject(HomeSessionService);
  private readonly view$ = new BehaviorSubject<RecipeView>('popular');
  protected selectedView: RecipeView = 'popular';
  protected usernameOrEmail = '';
  protected password = '';
  protected signingIn = false;
  protected loginError = '';
  protected readonly views: { id: RecipeView; label: string }[] = [
    { id: 'popular', label: 'Popular' },
    { id: 'latest', label: 'Latest' },
    { id: 'cookable', label: 'Can cook' },
  ];
  protected readonly viewCopy = {
    popular: {
      title: 'Popular recipes',
      list: 'Popular recipes, highest rated first',
      empty: 'No recipes were rated in the previous month.',
    },
    latest: {
      title: 'Latest recipes',
      list: 'Latest recipes, newest first',
      empty: 'No published recipes are available yet.',
    },
    cookable: {
      title: 'Recipes you can cook',
      list: 'Recipes you can cook, newest first',
      empty: 'No recipes can be prepared with your available ingredients.',
    },
  };
  protected readonly state$ = this.view$.pipe(
    switchMap((view) => {
      const request =
        view === 'cookable'
          ? forkJoin({
              page: this.recipes.getHomeRecipes(view),
              inventory: this.inventory.getAvailableIngredients(),
            })
          : this.recipes
              .getHomeRecipes(view)
              .pipe(map((page) => ({ page, inventory: [] as IngredientAmount[] })));
      return request.pipe(
        map(({ page, inventory }): HomeState => ({
          status: 'ready',
          recipes: page.recipes,
          ratingMonth: page.ratingMonth,
          inventory,
        })),
        startWith<HomeState>({ status: 'loading', recipes: [], inventory: [] }),
        catchError((error: HttpErrorResponse) =>
          of<HomeState>({
            status: error.status === 401 && view === 'cookable' ? 'unauthorized' : 'error',
            recipes: [],
            inventory: [],
            error:
              error.status === 403
                ? 'Your account cannot access these ingredients. Please activate your account.'
                : 'Recipes could not be loaded. Please try again.',
          }),
        ),
      );
    }),
  );
  protected selectView(view: RecipeView): void {
    if (view === this.selectedView) return;
    this.selectedView = view;
    this.loginError = '';
    this.view$.next(view);
  }
  protected retry(): void {
    this.view$.next(this.selectedView);
  }
  protected signIn(): void {
    if (this.signingIn || !this.usernameOrEmail.trim() || !this.password) return;
    this.signingIn = true;
    this.loginError = '';
    this.session
      .login(this.usernameOrEmail.trim(), this.password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.password = '';
          this.signingIn = false;
          this.retry();
        },
        error: (error: HttpErrorResponse) => {
          this.password = '';
          this.signingIn = false;
          this.loginError =
            error.status === 401
              ? 'Incorrect username/email or password.'
              : error.status === 403
                ? 'Activate your account before signing in.'
                : 'Sign in is unavailable. Please try again.';
        },
      });
  }
  protected signOut(): void {
    this.session.logout();
    this.retry();
  }
}
