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
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  forkJoin,
  from,
  of,
  timeout,
  TimeoutError,
  concatMap,
  switchMap,
  map,
  toArray,
  finalize,
  Observable,
  catchError
} from 'rxjs';

import {
  RecipeService,
  CreateRecipeRequest,
  CreatedRecipeResponse,
  RecipeQuantityUnit,
  RecipePhotoResponse
} from '../../../../core/services/recipe.service';

import { MyRecipesService } from '../../services/my-recipes.service';
import { RecipeFormComponent } from '../../components/recipe-form/recipe-form.component';

import {
  RecipeFormData,
  RecipeFormCatalogs,
  createEmptyRecipeForm
} from '../../models/recipe-form.model';

import { RecipeStep } from '../../../../shared/models/recipe-step.model';

import { AuthenticatedImageDirective } from '../../../../shared/directives/authenticated-image.directive';

interface StoredStepPhotos {
  stepId: number;
  stepOrder: number;
  stepTitle: string;
  photos: RecipePhotoResponse[];
}

@Component({
  selector: 'app-edit-recipe',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RecipeFormComponent,
    AuthenticatedImageDirective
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
  loadingPhotos = false;

  error = '';
  success = '';
  photoError = '';

  allowed = false;

  storedRecipePhotos: RecipePhotoResponse[] = [];
  storedStepPhotos: StoredStepPhotos[] = [];

  private originalSteps: RecipeStep[] = [];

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
    this.success = '';
    this.photoError = '';
    this.allowed = false;

    this.storedRecipePhotos = [];
    this.storedStepPhotos = [];

    this.cdr.markForCheck();

    forkJoin({
      recipe: this.catalogService.getRecipe(id),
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
          const currentUsername = this.recipes.getCurrentUsername();

          if (
            currentUsername === null ||
            result.recipe.author !== currentUsername
          ) {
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

          const steps: RecipeStep[] = (result.recipe.steps ?? [])
            .slice()
            .sort((a, b) => a.stepOrder - b.stepOrder)
            .map(step => ({
              title: step.title,
              explanation: step.description,
              preparationType: step.preparationType,
              durationMinutes: step.durationMinutes,
              photos: []
            }));

          this.originalSteps = steps.map(step => ({
            ...step,
            photos: []
          }));

          this.formData = {
            ...createEmptyRecipeForm(),

            title: result.recipe.name,
            description: result.recipe.description,

            mealTypeId: result.recipe.mealTypeId ?? null,
            dishTypeId: result.recipe.dishTypeId ?? null,
            dietTypeId: result.recipe.dietTypeId ?? null,

            servings: result.recipe.servings,
            totalPreparationMinutes: result.recipe.preparationMinutes,

            originCountry: result.recipe.originCountry ?? '',
            originRegion: result.recipe.originRegion ?? '',
            originCity: result.recipe.originCity ?? '',

            story: result.recipe.story ?? '',

            ingredients: result.recipe.ingredients.map(item => ({
              ingredientId: item.ingredientId,
              quantity: Number(item.quantity),
              unit: item.unit.toUpperCase()
            })),

            steps
          };

          this.loading = false;

          this.loadStoredPhotos(id, result.recipe);

          this.cdr.markForCheck();
        },
        error: (response: unknown) => {
          this.loading = false;

          if (response instanceof TimeoutError) {
            this.error =
              'Loading took too long. Check the backend connection and try again.';
          } else if (
            response instanceof HttpErrorResponse &&
            response.status === 401
          ) {
            this.error =
              'Your login session has expired. Log out and sign in again.';
          } else if (
            response instanceof HttpErrorResponse &&
            response.status === 404
          ) {
            this.error = 'Recipe not found.';
          } else if (
            response instanceof HttpErrorResponse &&
            response.status === 0
          ) {
            this.error = 'Cannot reach the backend on port 8080.';
          } else {
            this.error = 'Failed to load recipe and catalogs.';
          }

          this.cdr.markForCheck();
        }
      });
  }

  private loadStoredPhotos(
    recipeId: number,
    recipe: CreatedRecipeResponse
  ): void {
    this.loadingPhotos = true;
    this.photoError = '';

    const steps = recipe.steps ?? [];

    const stepRequests = steps.map(step =>
      this.catalogService.getStepPhotos(recipeId, step.id).pipe(
        map(photos => ({
          stepId: step.id,
          stepOrder: step.stepOrder,
          stepTitle: step.title,
          photos
        }))
      )
    );

    const stepPhotosRequest: Observable<StoredStepPhotos[]> =
      stepRequests.length > 0
        ? forkJoin(stepRequests)
        : of([]);

    forkJoin({
      recipePhotos: this.catalogService.getRecipePhotos(recipeId),
      stepPhotos: stepPhotosRequest
    })
      .pipe(
        timeout({ first: 10000 }),
        catchError((response: unknown) => {
          this.photoError = this.photoLoadError(response);

          return of({
            recipePhotos: [] as RecipePhotoResponse[],
            stepPhotos: [] as StoredStepPhotos[]
          });
        }),
        finalize(() => {
          this.loadingPhotos = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(result => {
        this.storedRecipePhotos = result.recipePhotos;

        this.storedStepPhotos = result.stepPhotos
          .slice()
          .sort((a, b) => a.stepOrder - b.stepOrder);

        this.cdr.markForCheck();
      });
  }

  get mainPhoto(): RecipePhotoResponse | null {
    return this.storedRecipePhotos.find(
      photo => photo.mainPhoto
    ) ?? null;
  }

  get additionalPhotos(): RecipePhotoResponse[] {
    return this.storedRecipePhotos.filter(
      photo => !photo.mainPhoto
    );
  }

  getPhotoUrl(photo: RecipePhotoResponse): string {
    return this.catalogService.getPhotoUrl(
      photo.recipeId,
      photo.id
    );
  }

  getStepPhotosByOrder(stepOrder: number): RecipePhotoResponse[] {
    return this.storedStepPhotos.find(
      item => item.stepOrder === stepOrder
    )?.photos ?? [];
  }

  private photoLoadError(response: unknown): string {
    if (response instanceof TimeoutError) {
      return 'Loading saved photos took too long.';
    }

    if (response instanceof HttpErrorResponse) {
      return `Unable to load saved photos (HTTP ${response.status}).`;
    }

    return 'Unable to load saved recipe photos.';
  }

  onFormDataChange(data: RecipeFormData): void {
    if (this.saving || this.deleting) {
      return;
    }

    this.formData = data;
    this.error = '';
    this.success = '';
  }

  onDescriptionChange(value: string): void {
    if (this.saving || this.deleting) {
      return;
    }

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
    this.formData = data;

    if (!data.title.trim()) {
      this.error = 'Recipe name is required.';
      return;
    }

    if (!data.description.trim()) {
      this.error = 'Recipe description is required.';
      return;
    }

    if (
      data.media.videoFile !== null ||
      data.media.videoUrl.trim().length > 0
    ) {
      this.error =
        'Video publishing is not supported by the backend yet.';
      return;
    }

    const ingredients: CreateRecipeRequest['ingredients'] = [];

    for (const item of data.ingredients) {
      if (
        item.ingredientId === null ||
        item.quantity === null ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0
      ) {
        this.error =
          'Every ingredient must have a valid ID and positive quantity.';
        return;
      }

      const unit = this.normalizeUnit(item.unit);

      if (!unit) {
        this.error =
          'Supported ingredient units are G, KG, ML, L and PIECE.';
        return;
      }

      ingredients.push({
        ingredientId: item.ingredientId,
        quantity: Number(item.quantity),
        unit
      });
    }

    if (
      data.totalPreparationMinutes === null ||
      data.totalPreparationMinutes <= 0
    ) {
      this.error = 'Total preparation time must be positive.';
      return;
    }

    if (
      !Number.isInteger(data.servings) ||
      data.servings <= 0
    ) {
      this.error = 'Servings must be a positive whole number.';
      return;
    }

    const stepsChanged = this.haveStepsChanged(data.steps);

    if (
      data.media.mainPhoto !== null &&
      this.mainPhoto !== null
    ) {
      this.error =
        'This recipe already has a main photo. ' +
        'Replacing it requires backend support. ' +
        'You can still add additional photos.';
      return;
    }

    const request: CreateRecipeRequest = {
      name: data.title.trim(),
      description: data.description.trim(),
      preparationMinutes: Number(data.totalPreparationMinutes),
      servings: Number(data.servings),
      ingredients,

      mealTypeId: data.mealTypeId,
      dishTypeId: data.dishTypeId,
      dietTypeId: data.dietTypeId,

      originCountry: data.originCountry.trim() || null,
      originRegion: data.originRegion.trim() || null,
      originCity: data.originCity.trim() || null,

      story: data.story.trim() || null
    };

    if (stepsChanged) {
      request.steps = data.steps.map((step, index) => ({
        stepOrder: index + 1,
        title: step.title.trim(),
        description: step.explanation.trim(),
        preparationType: step.preparationType,
        durationMinutes: step.durationMinutes
      }));
    }

    const confirmation = stepsChanged
      ? 'Save changes to this recipe? Changing preparation steps replaces ' +
        'their existing records and deletes previously uploaded step photos. ' +
        'Newly selected photos will be uploaded after saving.'
      : 'Save changes to this recipe? Existing preparation steps ' +
        'and their stored photos will be preserved.';

    if (!window.confirm(confirmation)) {
      return;
    }

    const recipeId = this.recipeId;

    this.saving = true;
    this.cdr.markForCheck();

    let recipeUpdated = false;

    this.catalogService.updateRecipe(recipeId, request)
      .pipe(
        switchMap(recipe => {
          recipeUpdated = true;

          const uploads: Observable<RecipePhotoResponse>[] = [];

          if (data.media.mainPhoto) {
            uploads.push(
              this.catalogService.uploadRecipePhoto(
                recipeId,
                data.media.mainPhoto,
                true
              )
            );
          }

          for (const photo of data.media.additionalPhotos) {
            uploads.push(
              this.catalogService.uploadRecipePhoto(
                recipeId,
                photo,
                false
              )
            );
          }

          for (let index = 0; index < data.steps.length; index++) {
            const photos = data.steps[index].photos;

            if (photos.length === 0) {
              continue;
            }

            const savedStep = recipe.steps?.find(
              step => step.stepOrder === index + 1
            );

            if (!savedStep) {
              throw new Error(
                `Cannot find saved preparation step ${index + 1}.`
              );
            }

            for (const photo of photos) {
              uploads.push(
                this.catalogService.uploadStepPhoto(
                  recipeId,
                  savedStep.id,
                  photo
                )
              );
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
        }),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (recipe: CreatedRecipeResponse) => {
          this.success =
            `Recipe "${recipe.name}" was updated successfully. ` +
            'Recipe details and selected photos were saved.';

          this.error = '';

          this.formData = {
            ...this.formData,
            mealTypeId: recipe.mealTypeId ?? this.formData.mealTypeId,
            dishTypeId: recipe.dishTypeId ?? this.formData.dishTypeId,
            dietTypeId: recipe.dietTypeId ?? this.formData.dietTypeId,
            originCountry: recipe.originCountry ?? this.formData.originCountry,
            originRegion: recipe.originRegion ?? this.formData.originRegion,
            originCity: recipe.originCity ?? this.formData.originCity,
            story: recipe.story ?? this.formData.story,
            media: {
              mainPhoto: null,
              additionalPhotos: [],
              videoFile: null,
              videoUrl: ''
            },
            steps: this.formData.steps.map(step => ({
              ...step,
              photos: []
            }))
          };

          this.originalSteps = this.formData.steps.map(step => ({
            ...step,
            photos: []
          }));

          this.loadStoredPhotos(recipeId, recipe);

          this.cdr.markForCheck();
        },
        error: (response: unknown) => {
          if (recipeUpdated) {
            this.error =
              'Recipe changes were saved, but one or more photo uploads ' +
              'failed. Please reload the recipe before trying again. ' +
              this.errorMessage(response);
          } else {
            this.error = this.errorMessage(response);
          }

          this.cdr.markForCheck();
        }
      });
  }

  private haveStepsChanged(steps: RecipeStep[]): boolean {
    if (steps.length !== this.originalSteps.length) {
      return true;
    }

    return steps.some((step, index) => {
      const original = this.originalSteps[index];

      return (
        step.title !== original.title ||
        step.explanation !== original.explanation ||
        step.preparationType !== original.preparationType ||
        step.durationMinutes !== original.durationMinutes
      );
    });
  }

  private normalizeUnit(
    value: string
  ): RecipeQuantityUnit | null {
    switch (value.trim().toUpperCase()) {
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

  private errorMessage(response: unknown): string {
    if (response instanceof HttpErrorResponse) {
      switch (response.status) {
        case 0:
          return 'Cannot reach the backend on port 8080.';
        case 401:
          return 'Your session has expired. Please sign in again.';
        case 403:
          return 'You do not have permission to edit this recipe.';
        case 404:
          return 'Recipe not found.';
        case 409:
          return 'You already have a recipe with this name.';
        default:
          return `Failed to update recipe (HTTP ${response.status}).`;
      }
    }

    if (response instanceof Error) {
      return response.message;
    }

    return 'Failed to update recipe.';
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
        error: (response: HttpErrorResponse) => {
          this.deleting = false;

          if (response.status === 403) {
            this.error = 'You do not have permission to delete this recipe.';
          } else if (response.status === 409) {
            this.error =
              'This recipe cannot be deleted because it has modifications.';
          } else {
            this.error = 'Failed to delete recipe.';
          }

          this.cdr.markForCheck();
        }
      });
  }
}