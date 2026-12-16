import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, timeout, TimeoutError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  RecipeService
} from '../../../../core/services/recipe.service';

import {
  MyRecipesService,
  RecipeUpdateRequest
} from '../../services/my-recipes.service';

import { RecipeFormComponent } from '../../components/recipe-form/recipe-form.component';

import {
  RecipeFormData,
  RecipeFormCatalogs,
  createEmptyRecipeForm
} from '../../models/recipe-form.model';

@Component({
  selector: 'app-edit-recipe',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RecipeFormComponent
  ],
  templateUrl: './edit-recipe.component.html',
  styleUrl: './edit-recipe.component.css'
})
export class EditRecipeComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recipes = inject(MyRecipesService);
  private readonly catalogService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  recipeId: number | null = null;

  formData: RecipeFormData = createEmptyRecipeForm();

  catalogs: RecipeFormCatalogs = {
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    ingredients: []
  };

  loading = true;
  saving = false;
  deleting = false;

  error = '';
  success = '';
  allowed = false;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.loading = false;
      this.error = 'Invalid recipe ID.';
      this.cdr.markForCheck();
      return;
    }

    this.recipeId = id;
    this.loadRecipe(id);
  }

  loadRecipe(id: number): void {
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    forkJoin({
      recipe: this.recipes.getRecipe(id),
      mealTypes: this.catalogService.getCatalog('meal-types'),
      dishTypes: this.catalogService.getCatalog('dish-types'),
      dietTypes: this.catalogService.getCatalog('diet-types'),
      ingredients: this.catalogService.getIngredients()
    })
      .pipe(
        timeout({ first: 10000 }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: result => {
          if (!this.recipes.isOwner(result.recipe)) {
            this.allowed = false;
            this.error = 'You can only edit your own recipes.';
            this.loading = false;
            this.cdr.markForCheck();
            return;
          }

          this.allowed = true;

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

          this.formData = {
            ...createEmptyRecipeForm(),
            title: result.recipe.name,
            description: result.recipe.description,
            totalPreparationMinutes: result.recipe.preparationMinutes,
            servings: result.recipe.servings,
            ingredients: result.recipe.ingredients.map(item => ({
              ingredientId: item.ingredientId,
              quantity: Number(item.quantity),
              unit: item.unit.toUpperCase()
            }))
          };

          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (response: unknown) => {
          this.loading = false;

          if (response instanceof TimeoutError) {
            this.error = 'Loading took too long. Check the backend connection and try again.';
          } else if (response instanceof HttpErrorResponse && response.status === 401) {
            this.error = 'Your login session has expired. Log out and sign in again.';
          } else if (response instanceof HttpErrorResponse && response.status === 404) {
            this.error = 'Recipe not found.';
          } else if (response instanceof HttpErrorResponse && response.status === 0) {
            this.error = 'Cannot reach the backend on port 8080.';
          } else {
            this.error = 'Failed to load recipe and catalogs.';
          }

          this.cdr.markForCheck();
        }
      });
  }

  onFormDataChange(data: RecipeFormData): void {
    this.formData = data;
    this.error = '';
    this.success = '';
  }

  onDescriptionChange(value: string): void {
    this.formData = {
      ...this.formData,
      description: value
    };

    this.error = '';
    this.success = '';
  }

  saveRecipe(data: RecipeFormData): void {
    if (
      this.recipeId === null ||
      !this.allowed ||
      this.saving ||
      this.deleting
    ) {
      return;
    }

    this.error = '';
    this.success = '';

    if (!data.description.trim()) {
      this.error = 'Recipe description is required.';
      return;
    }

    if (
      data.ingredients.some(item =>
        item.ingredientId === null ||
        item.quantity === null ||
        !['G', 'KG', 'ML', 'L', 'PIECE'].includes(item.unit.toUpperCase())
      )
    ) {
      this.error =
        'The current server requires ingredient quantities and valid units.';
      return;
    }

    const confirmed = window.confirm(
      'Save changes to this recipe? The current server will save only ' +
      'the name, description, preparation time, servings and ingredients. ' +
      'Other form fields will not be saved.'
    );

    if (!confirmed) {
      return;
    }

    const request: RecipeUpdateRequest = {
      name: data.title.trim(),
      description: data.description.trim(),
      preparationMinutes: Number(data.totalPreparationMinutes),
      servings: Number(data.servings),
      ingredients: data.ingredients.map(item => ({
        ingredientId: Number(item.ingredientId),
        quantity: Number(item.quantity),
        unit: item.unit.toUpperCase() as
          'G' | 'KG' | 'ML' | 'L' | 'PIECE'
      }))
    };

    this.saving = true;

    this.recipes.updateRecipe(this.recipeId, request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving = false;
          this.success = 'Supported recipe fields updated successfully.';
          this.cdr.markForCheck();
        },
        error: response => {
          this.saving = false;

          if (response.status === 403) {
            this.error = 'You do not have permission to edit this recipe.';
          } else if (response.status === 404) {
            this.error = 'Recipe not found.';
          } else if (response.status === 409) {
            this.error = 'You already have a recipe with this name.';
          } else {
            this.error = 'Failed to update recipe.';
          }

          this.cdr.markForCheck();
        }
      });
  }

  deleteRecipe(): void {
    if (
      this.recipeId === null ||
      !this.allowed ||
      this.saving ||
      this.deleting
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${this.formData.title}"?`
    );

    if (!confirmed) {
      return;
    }

    this.deleting = true;
    this.error = '';

    this.recipes.deleteRecipe(this.recipeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting = false;
          this.cdr.markForCheck();
          this.router.navigate(['/recipes/mine']);
        },
        error: response => {
          this.deleting = false;

          if (response.status === 403) {
            this.error = 'You do not have permission to delete this recipe.';
          } else {
            this.error = 'Failed to delete recipe.';
          }

          this.cdr.markForCheck();
        }
      });
  }
}