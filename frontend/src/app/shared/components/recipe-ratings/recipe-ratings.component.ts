import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, Input, OnChanges, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RecipeRatingSummary, RecipeService } from '../../../core/services/recipe.service';

@Component({
  selector: 'app-recipe-ratings',
  imports: [DecimalPipe],
  templateUrl: './recipe-ratings.component.html',
  styleUrl: './recipe-ratings.component.css'
})
export class RecipeRatingsComponent implements OnChanges {
  @Input({ required: true }) recipeId!: number;

  private readonly recipes = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);

  protected readonly stars = [1, 2, 3, 4, 5];
  protected summary: RecipeRatingSummary | null = null;
  protected selected = 0;
  protected loading = false;
  protected saving = false;
  protected error = '';
  protected message = '';

  ngOnChanges(): void {
    this.load();
  }

  protected load(): void {
    const recipeId = this.recipeId;
    this.loading = true;
    this.saving = false;
    this.summary = null;
    this.selected = 0;
    this.error = '';
    this.message = '';

    this.recipes.getRecipeRating(recipeId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: rating => {
        if (this.recipeId !== recipeId) return;
        this.setRating(rating);
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        if (this.recipeId !== recipeId) return;
        this.error = 'Ratings could not be loaded.';
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  protected save(): void {
    if (!this.summary || this.saving || this.loading || this.selected < 1 ||
        this.selected > 5 || this.selected === this.summary.userRating) return;

    const recipeId = this.recipeId;
    this.saving = true;
    this.error = '';
    this.message = '';

    this.recipes.saveRecipeRating(recipeId, this.selected)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: rating => {
          if (this.recipeId !== recipeId) return;
          this.setRating(rating);
          this.saving = false;
          this.message = 'Your rating has been saved.';
          this.changeDetector.markForCheck();
        },
        error: () => {
          if (this.recipeId !== recipeId) return;
          this.saving = false;
          this.error = 'Your rating could not be saved.';
          this.changeDetector.markForCheck();
        }
      });
  }

  private setRating(rating: RecipeRatingSummary): void {
    this.summary = rating;
    this.selected = rating.userRating ?? 0;
  }
}
