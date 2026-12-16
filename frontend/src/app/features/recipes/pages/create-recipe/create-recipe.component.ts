import {
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';

import { RecipeService } from '../../../../core/services/recipe.service';
import { RecipeFormComponent } from '../../components/recipe-form/recipe-form.component';

import {
  RecipeFormCatalogs,
  RecipeFormData,
  RecipeIngredientOption,
  createEmptyRecipeForm
} from '../../models/recipe-form.model';

@Component({
  selector: 'app-create-recipe',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RecipeFormComponent
  ],
  templateUrl: './create-recipe.component.html',
  styleUrl: './create-recipe.component.css'
})
export class CreateRecipeComponent implements OnInit {

  private readonly recipeService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly draftKey = 'recipeapp_create_recipe_draft';

  formData: RecipeFormData = createEmptyRecipeForm();

  catalogs: RecipeFormCatalogs = {
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    ingredients: []
  };

  loading = true;
  error = '';
  success = '';

  private readonly requestedAllergens = new Set<number>();

  ngOnInit(): void {
    this.restoreDraft();
    this.loadCatalogs();
  }

  loadCatalogs(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      mealTypes: this.recipeService.getCatalog('meal-types'),
      dishTypes: this.recipeService.getCatalog('dish-types'),
      dietTypes: this.recipeService.getCatalog('diet-types'),
      ingredients: this.recipeService.getIngredients()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.catalogs = {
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
              allergens: []
            }))
          };

          this.loading = false;
          this.loadSelectedAllergens();
        },
        error: () => {
          this.loading = false;
          this.error = 'Failed to load recipe catalogs.';
        }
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
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: result => {
            const ingredients: RecipeIngredientOption[] =
              this.catalogs.ingredients.map(ingredient =>
                ingredient.id === id
                  ? {
                      ...ingredient,
                      allergens: result.allergens.map(
                        allergen => allergen.name
                      )
                    }
                  : ingredient
              );

            this.catalogs = {
              ...this.catalogs,
              ingredients
            };
          },
          error: () => {
            this.requestedAllergens.delete(id);
          }
        });
    }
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

    const hasPhotos = this.formData.steps.some(
      step => step.photos.length > 0
    );

    const draft: RecipeFormData = {
      ...this.formData,
      steps: this.formData.steps.map(step => ({
        ...step,
        photos: []
      }))
    };

    try {
      localStorage.setItem(this.draftKey, JSON.stringify(draft));

      this.success = hasPhotos
        ? 'Draft saved locally. Selected photos are not stored and must be selected again.'
        : 'Recipe draft saved locally. It has not been published.';
    } catch {
      this.error = 'Unable to save the recipe draft in this browser.';
    }
  }

  private restoreDraft(): void {
    const saved = localStorage.getItem(this.draftKey);

    if (!saved) {
      return;
    }

    try {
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
          : []
      };
    } catch {
      localStorage.removeItem(this.draftKey);
    }
  }

  clearDraft(): void {
    const confirmed = window.confirm(
      'Discard the current recipe draft?'
    );

    if (!confirmed) {
      return;
    }

    localStorage.removeItem(this.draftKey);
    this.formData = createEmptyRecipeForm();
    this.error = '';
    this.success = '';
    this.requestedAllergens.clear();
  }
}