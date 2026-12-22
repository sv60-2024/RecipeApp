import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  forkJoin,
  of,
  from,
  map,
  catchError,
  finalize,
  timeout,
  TimeoutError,
  concatMap,
  switchMap,
  toArray,
  tap,
  Observable
} from 'rxjs';

import {
  RecipeService,
  CreateRecipeRequest,
  RecipeQuantityUnit,
  RecipePhotoResponse,
  CreatedRecipeResponse
} from '../../../../core/services/recipe.service';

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
  saving = false;

  error = '';
  success = '';

  createdRecipeId: number | null = null;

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
        this.cdr.markForCheck();
      });
  }

  onFormDataChange(data: RecipeFormData): void {
    if (this.saving || this.createdRecipeId !== null) {
      return;
    }

    this.formData = data;
    this.success = '';
    this.error = '';

    this.loadSelectedAllergens();
  }

  onDescriptionChange(value: string): void {
    if (this.saving || this.createdRecipeId !== null) {
      return;
    }

    this.formData = {
      ...this.formData,
      description: value
    };

    this.success = '';
    this.error = '';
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
      return 'Catalogs are taking too long to respond. Try Retry.';
    }

    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Your login session is invalid or expired. Please sign in again.';
      }

      if (error.status === 403) {
        return 'Your account does not have permission to load recipe catalogs.';
      }

      if (error.status === 0) {
        return 'Cannot reach the backend. Make sure Spring Boot is running on port 8080.';
      }

      return `Failed to load recipe catalogs (HTTP ${error.status}).`;
    }

    return 'Unable to read recipe catalog data.';
  }

  onSubmit(data: RecipeFormData): void {
    if (this.saving) {
      return;
    }

    if (this.createdRecipeId !== null) {
      this.error =
        `Recipe ${this.createdRecipeId} has already been created. ` +
        'Do not submit it again.';
      return;
    }

    this.formData = data;
    this.error = '';
    this.success = '';

    if (!data.description.trim()) {
      this.error = 'Recipe description is required.';
      return;
    }

    if (
      data.ingredients.some(
        item => item.quantity === null ||
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0
      )
    ) {
      this.error =
        'Please enter a positive quantity for every ingredient before publishing.';
      return;
    }

    if (
      data.media.videoFile !== null ||
      data.media.videoUrl.trim().length > 0
    ) {
      this.error =
        'Video publishing is not supported by the backend yet. ' +
        'Please remove the video file or link before publishing.';
      return;
    }

    const request = this.buildRecipeRequest(data);

    if (!request) {
      return;
    }

    this.saving = true;
    this.cdr.markForCheck();

    this.recipeService.createRecipe(request)
      .pipe(
        tap(recipe => {
          this.createdRecipeId = recipe.id;
        }),
        switchMap(recipe => this.uploadPhotos(recipe, data)),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: recipe => {
          try {
            localStorage.removeItem(this.draftKey);
          } catch {
          }

          this.success =
            `Recipe "${recipe.name}" was created successfully (ID: ${recipe.id}). ` +
            'Its details, ingredients, preparation steps and selected photos have been saved.';

          this.error = '';
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          if (this.createdRecipeId !== null) {
            this.error =
              `Recipe ${this.createdRecipeId} was created, but one or more photos ` +
              'could not be uploaded. Do not create the recipe again. ' +
              this.requestErrorMessage(error);
          } else {
            this.error = this.requestErrorMessage(error);
          }

          this.cdr.markForCheck();
        }
      });
  }

  private buildRecipeRequest(
    data: RecipeFormData
  ): CreateRecipeRequest | null {
    const ingredients: CreateRecipeRequest['ingredients'] = [];

    for (const item of data.ingredients) {
      if (item.ingredientId === null || item.quantity === null) {
        this.error = 'Every ingredient must have an ID and quantity.';
        return null;
      }

      const unit = this.normalizeUnit(item.unit);

      if (!unit) {
        this.error =
          `Unsupported ingredient unit: "${item.unit}". ` +
          'Supported units are G, KG, ML, L and PIECE.';
        return null;
      }

      ingredients.push({
        ingredientId: item.ingredientId,
        quantity: Number(item.quantity),
        unit
      });
    }

    if (data.totalPreparationMinutes === null) {
      this.error = 'Total preparation time is required.';
      return null;
    }

    if (
      data.mealTypeId === null ||
      data.dishTypeId === null ||
      data.dietTypeId === null
    ) {
      this.error =
        'Meal type, dish type and diet type are required.';
      return null;
    }

    return {
      name: data.title.trim(),
      description: data.description.trim(),
      preparationMinutes: data.totalPreparationMinutes,
      servings: data.servings,
      ingredients,

      mealTypeId: data.mealTypeId,
      dishTypeId: data.dishTypeId,
      dietTypeId: data.dietTypeId,

      originCountry: data.originCountry.trim() || null,
      originRegion: data.originRegion.trim() || null,
      originCity: data.originCity.trim() || null,

      story: data.story.trim() || null,

      steps: data.steps.map((step, index) => ({
        stepOrder: index + 1,
        title: step.title.trim(),
        description: step.explanation.trim(),
        preparationType: step.preparationType,
        durationMinutes: step.durationMinutes
      }))
    };
  }

  private normalizeUnit(
    value: string
  ): RecipeQuantityUnit | null {
    const normalized = value.trim().toUpperCase();

    switch (normalized) {
      case 'G':
        return 'G';
      case 'KG':
        return 'KG';
      case 'ML':
        return 'ML';
      case 'L':
        return 'L';
      case 'PIECE':
      case 'PCS':
        return 'PIECE';
      default:
        return null;
    }
  }

  private uploadPhotos(
    recipe: CreatedRecipeResponse,
    data: RecipeFormData
  ): Observable<CreatedRecipeResponse> {
    const uploads: Observable<RecipePhotoResponse>[] = [];

    if (data.media.mainPhoto) {
      uploads.push(
        this.recipeService.uploadRecipePhoto(
          recipe.id,
          data.media.mainPhoto,
          true
        )
      );
    }

    for (const photo of data.media.additionalPhotos) {
      uploads.push(
        this.recipeService.uploadRecipePhoto(
          recipe.id,
          photo,
          false
        )
      );
    }

    for (let index = 0; index < data.steps.length; index++) {
      const responseStep = recipe.steps?.find(
        step => step.stepOrder === index + 1
      );

      const photos = data.steps[index].photos;

      if (photos.length > 0 && !responseStep) {
        return new Observable<CreatedRecipeResponse>(subscriber => {
          subscriber.error(
            new Error(
              `Backend did not return the saved ID for step ${index + 1}.`
            )
          );
        });
      }

      if (responseStep) {
        for (const photo of photos) {
          uploads.push(
            this.recipeService.uploadStepPhoto(
              recipe.id,
              responseStep.id,
              photo
            )
          );
        }
      }
    }

    if (uploads.length === 0) {
      return of(recipe);
    }

    return from(uploads).pipe(
      concatMap(upload => upload),
      toArray(),
      map(() => recipe)
    );
  }

  private requestErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Cannot reach the backend. Check that Spring Boot is running.';
      }

      if (error.status === 401) {
        return 'Your session has expired. Please sign in again.';
      }

      if (error.status === 403) {
        return 'You do not have permission to perform this action.';
      }

      if (error.status === 409) {
        return 'A recipe with this name may already exist for your account.';
      }

      return `Server returned HTTP ${error.status}.`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'An unexpected error occurred.';
  }

  saveDraft(): void {
    if (this.saving || this.createdRecipeId !== null) {
      return;
    }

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
        ? 'Draft saved locally. Photos and uploaded videos are not stored. Select them again when you return.'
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
    if (this.saving || this.createdRecipeId !== null) {
      return;
    }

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