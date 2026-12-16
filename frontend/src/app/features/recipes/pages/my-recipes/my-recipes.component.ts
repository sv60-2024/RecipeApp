import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timeout } from 'rxjs';

import { MyRecipesService } from '../../services/my-recipes.service';
import { RecipeSummary } from '../../../../shared/models/recipe.model';

@Component({
  selector: 'app-my-recipes',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-recipes.component.html',
  styleUrl: './my-recipes.component.css'
})
export class MyRecipesComponent implements OnInit {

  private readonly service = inject(MyRecipesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  recipes: RecipeSummary[] = [];

  loading = true;
  deletingId: number | null = null;
  error = '';
  success = '';

  ngOnInit(): void {
    this.loadRecipes();
  }

  loadRecipes(): void {
    this.loading = true;
    this.error = '';

    this.service.getVisibleOwnRecipes()
      .pipe(
        timeout(10000),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (recipes: RecipeSummary[]) => {
          this.recipes = recipes;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.error = 'Failed to load your recipes.';
          this.loading = false;
          this.cdr.markForCheck();
        }
      });
  }

  deleteRecipe(recipe: RecipeSummary): void {
    if (!this.service.isOwner(recipe)) {
      this.error = 'You can only delete your own recipes.';
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${recipe.name}"? This action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    this.deletingId = recipe.id;
    this.error = '';
    this.success = '';

    this.service.deleteRecipe(recipe.id)
      .pipe(
        timeout(10000),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.recipes = this.recipes.filter(
            (item: RecipeSummary) => item.id !== recipe.id
          );

          this.deletingId = null;
          this.success = 'Recipe deleted successfully.';
          this.cdr.markForCheck();
        },
        error: response => {
          this.deletingId = null;

          if (response.status === 403) {
            this.error = 'You do not have permission to delete this recipe.';
          } else if (response.status === 404) {
            this.error = 'Recipe no longer exists.';
          } else {
            this.error = 'Failed to delete recipe.';
          }

          this.cdr.markForCheck();
        }
      });
  }
}