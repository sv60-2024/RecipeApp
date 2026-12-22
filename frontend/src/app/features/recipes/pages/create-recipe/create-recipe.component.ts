import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of, map, catchError, finalize, timeout, TimeoutError } from 'rxjs';

import { RecipeService } from '../../../../core/services/recipe.service';
import { RecipeFormComponent } from '../../components/recipe-form/recipe-form.component';
import {
  RecipeFormCatalogs,
  RecipeFormData,
  RecipeIngredientOption,
  createEmptyRecipeForm,
  createEmptyRecipeMedia
} from '../../models/recipe-form.model';

@Component({
  selector: 'app-create-recipe',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RecipeFormComponent],
  templateUrl: './create-recipe.component.html',
  styleUrl: './create-recipe.component.css'
})
export class CreateRecipeComponent implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly draftKey = 'recipeapp_create_recipe_draft';
  private readonly requestedAllergens = new Set<number>();

  formData: RecipeFormData = createEmptyRecipeForm();

  catalogs: RecipeFormCatalogs = {
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    ingredients: []
  };

  loading = false;
  error = '';
  success = '';

  ngOnInit(): void {
    this.restoreDraft();
    this.loadCatalogs();
  }

  loadCatalogs(): void {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    forkJoin({
      mealTypes: this.recipeService.getCatalog('meal-types'),
      dishTypes: this.recipeService.getCatalog('dish-types'),
      dietTypes: this.recipeService.getCatalog('diet-types'),
      ingredients: this.recipeService.getIngredients()
    })
      .pipe(
        timeout({ first: 10000 }),
        map(result => {
          if (
            !Array.isArray(result.mealTypes) ||
            !Array.isArray(result.dishTypes) ||
            !Array.isArray(result.dietTypes) ||
            !Array.isArray(result.ingredients)
          ) {
            throw new Error('Unexpected catalog response');
          }

          return {
            mealTypes: result.mealTypes.map(item => ({
              id: item.id,
              name: item.name
            })),
            dishTypes: result.dishTypes.map(item => ({
              id: item.id,
              name: item.name
            })),
            dietTypes: result.dietTypes.map(item => ({
              id: item.id,
              name: item.name
            })),
            ingredients: result.ingredients.map(item => ({
              id: item.id,
              name: item.name,
              unit: item.unit ?? '',
              branded: item.type === 'BRANDED',
              allergens: [] as string[]
            }))
          } satisfies RecipeFormCatalogs;
        }),
        catchError((error: unknown) => {
          this.error = this.catalogErrorMessage(error);
          return of(null);
        }),
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(catalogs => {
        if (!catalogs) {
          return;
        }

        this.catalogs = catalogs;
        this.requestedAllergens.clear();
        this.loadSelectedAllergens();
      });
  }

  onFormDataChange(data: RecipeFormData): void {
    this.formData = data;
    this.success = '';
    this.loadSelectedAllergens();
  }

  onDescriptionChange(value: string): void {
    this.formData = {
      ...this.formData,
      description: value
    };
    this.success = '';
  }

  private loadSelectedAllergens(): void {
    const ids = this.formData.ingredients
      .map(item => item.ingredientId)
      .filter((id): id is number => id !== null);

    for (const id of ids) {
      if (this.requestedAllergens.has(id)) {
        continue;
      }

      this.requestedAllergens.add(id);

      this.recipeService.getIngredientAllergens(id)
        .pipe(
          timeout({ first: 10000 }),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe({
          next: result => {
            const ingredients: RecipeIngredientOption[] =
              this.catalogs.ingredients.map(ingredient =>
                ingredient.id === id
                  ? {
                      ...ingredient,
                      allergens: result.allergens.map(allergen => allergen.name)
                    }
                  : ingredient
              );

            this.catalogs = {
              ...this.catalogs,
              ingredients
            };
            this.cdr.markForCheck();
          },
          error: () => {
            this.requestedAllergens.delete(id);
          }
        });
    }
  }

  private catalogErrorMessage(error: unknown): string {
    if (error instanceof TimeoutError) {
      return 'Catalogs are taking too long to respond. The form is available, but lists need the server. Try Retry.';
    }

    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Your login session is invalid or expired. Log out and sign in again to load the catalogs.';
      }

      if (error.status === 403) {
        return 'Your account does not have permission to load recipe catalogs.';
      }

      if (error.status === 0) {
        return 'Cannot reach the backend. Make sure Spring Boot is running on port 8080.';
      }

      return `Failed to load recipe catalogs (HTTP ${error.status}).`;
    }

    return 'Unable to read recipe catalog data. Check the server response.';
  }

  onSubmit(data: RecipeFormData): void {
    if (!data.description.trim()) {
      this.error = 'Recipe description is required.';
      return;
    }

    this.saveDraft();
  }

  saveDraft(): void {
    this.error = '';
    this.success = '';

    const hasUnsavedFiles =
      this.formData.media.mainPhoto !== null ||
      this.formData.media.additionalPhotos.length > 0 ||
      this.formData.media.videoFile !== null ||
      this.formData.steps.some(step => step.photos.length > 0);

    const draft: RecipeFormData = {
      ...this.formData,
      media: {
        ...createEmptyRecipeMedia(),
        videoUrl: this.formData.media.videoUrl
      },
      steps: this.formData.steps.map(step => ({
        ...step,
        photos: []
      }))
    };

    try {
      localStorage.setItem(this.draftKey, JSON.stringify(draft));

      this.success = hasUnsavedFiles
        ? 'Draft saved locally. Photos and uploaded video files are not stored. Please select them again when you return.'
        : 'Recipe draft saved locally. It has not been published.';
    } catch {
      this.error = 'Unable to save the recipe draft in this browser.';
    }
  }

  private restoreDraft(): void {
    try {
      const saved = localStorage.getItem(this.draftKey);

      if (!saved) {
        return;
      }

      const parsed = JSON.parse(saved) as Partial<RecipeFormData>;

      this.formData = {
        ...createEmptyRecipeForm(),
        ...parsed,
        ingredients: Array.isArray(parsed.ingredients)
          ? parsed.ingredients
          : [],
        steps: Array.isArray(parsed.steps)
          ? parsed.steps.map(step => ({
              ...step,
              photos: []
            }))
          : [],
        media: {
          ...createEmptyRecipeMedia(),
          videoUrl:
            typeof parsed.media?.videoUrl === 'string'
              ? parsed.media.videoUrl
              : ''
        }
      };
    } catch {
      this.formData = createEmptyRecipeForm();
    }
  }

  clearDraft(): void {
    const confirmed = window.confirm('Discard the current recipe draft?');

    if (!confirmed) {
      return;
    }

    try {
      localStorage.removeItem(this.draftKey);
    } catch {
      this.error = 'Could not remove saved draft.';
      return;
    }

    this.formData = createEmptyRecipeForm();
    this.error = '';
    this.success = '';
  }
}