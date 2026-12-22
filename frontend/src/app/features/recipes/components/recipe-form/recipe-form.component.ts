import {
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { RecipeStepsComponent } from '../../../../shared/components/recipe-steps/recipe-steps.component';
import { RecipeMediaComponent } from '../recipe-media/recipe-media.component';

import {
  RecipeStep,
  PreparationType
} from '../../../../shared/models/recipe-step.model';

import { PREPARATION_TYPES } from '../../../../shared/models/preparation-types';

import {
  RecipeFormCatalogs,
  RecipeFormData,
  RecipeIngredientInput,
  RecipeIngredientOption,
  RecipeMediaInput,
  createEmptyRecipeForm
} from '../../models/recipe-form.model';

@Component({
  selector: 'app-recipe-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RecipeStepsComponent,
    RecipeMediaComponent
  ],
  templateUrl: './recipe-form.component.html',
  styleUrl: './recipe-form.component.css'
})
export class RecipeFormComponent {

  @Input() formData: RecipeFormData = createEmptyRecipeForm();

  @Input() catalogs: RecipeFormCatalogs = {
    mealTypes: [],
    dishTypes: [],
    dietTypes: [],
    ingredients: []
  };

  @Input() mode: 'create' | 'edit' = 'create';

  @Input() disabled = false;

  @Input() submitLabel = 'Create Recipe';

  @Output() formDataChange = new EventEmitter<RecipeFormData>();

  @Output() formSubmit = new EventEmitter<RecipeFormData>();

  submitted = false;

  updateField<K extends keyof RecipeFormData>(
    field: K,
    value: RecipeFormData[K]
  ): void {
    if (this.disabled) {
      return;
    }

    this.updateForm({
      ...this.formData,
      [field]: value
    });
  }

  onStepsChange(steps: RecipeStep[]): void {
    this.updateField('steps', steps);
  }

  onMediaChange(media: RecipeMediaInput): void {
    this.updateField('media', media);
  }

  addIngredient(): void {
    if (this.disabled) {
      return;
    }

    const ingredient: RecipeIngredientInput = {
      ingredientId: null,
      quantity: null,
      unit: ''
    };

    this.updateField('ingredients', [
      ...this.formData.ingredients,
      ingredient
    ]);
  }

  removeIngredient(index: number): void {
    if (this.disabled) {
      return;
    }

    this.updateField(
      'ingredients',
      this.formData.ingredients.filter(
        (_: RecipeIngredientInput, i: number) => i !== index
      )
    );
  }

  updateIngredient(
    index: number,
    field: keyof RecipeIngredientInput,
    value: number | string | null
  ): void {
    if (this.disabled) {
      return;
    }

    const ingredient = this.formData.ingredients[index];

    if (!ingredient) {
      return;
    }

    if (field === 'ingredientId') {
      ingredient.ingredientId = value === null
        ? null
        : Number(value);
    } else if (field === 'quantity') {
      ingredient.quantity = value === null
        ? null
        : Number(value);
    } else {
      ingredient.unit = String(value ?? '');
    }

    this.updateField(
      'ingredients',
      [...this.formData.ingredients]
    );
  }

  onIngredientSelected(index: number, value: number | null): void {
    if (this.disabled) {
      return;
    }

    const ingredient = this.formData.ingredients[index];

    if (!ingredient) {
      return;
    }

    const ingredientId: number | null =
      value === null ? null : Number(value);

    const selected: RecipeIngredientOption | undefined =
      this.catalogs.ingredients.find(
        (item: RecipeIngredientOption) =>
          item.id === ingredientId
      );

    ingredient.ingredientId = ingredientId;
    ingredient.unit = selected?.unit ?? '';

    this.updateField(
      'ingredients',
      [...this.formData.ingredients]
    );
  }

  getIngredient(
    id: number | null
  ): RecipeIngredientOption | undefined {
    return this.catalogs.ingredients.find(
      (ingredient: RecipeIngredientOption) =>
        ingredient.id === id
    );
  }

  getAllergens(): string[] {
    const allergens: string[] = this.formData.ingredients.flatMap(
      (item: RecipeIngredientInput): string[] =>
        this.getIngredient(item.ingredientId)?.allergens ?? []
    );

    return [...new Set<string>(allergens)];
  }

  isIngredientValid(ingredient: RecipeIngredientInput): boolean {
    if (ingredient.ingredientId === null) {
      return false;
    }

    if (!this.getIngredient(ingredient.ingredientId)) {
      return false;
    }

    if (!ingredient.unit.trim()) {
      return false;
    }

    if (
      ingredient.quantity !== null &&
      (
        !Number.isFinite(ingredient.quantity) ||
        ingredient.quantity <= 0
      )
    ) {
      return false;
    }

    return true;
  }

  isStepValid(step: RecipeStep): boolean {
    if (!step.title.trim() || !step.explanation.trim()) {
      return false;
    }

    const type: PreparationType | undefined =
      PREPARATION_TYPES.find(
        (item: PreparationType) =>
          item.value === step.preparationType
      );

    if (!type) {
      return false;
    }

    if (step.durationMinutes === null) {
      return !type.requiresDuration;
    }

    return (
      Number.isInteger(step.durationMinutes) &&
      step.durationMinutes > 0
    );
  }

  isValid(): boolean {
    const form: RecipeFormData = this.formData;

    if (!form.title.trim()) {
      return false;
    }

    if (
      !Number.isInteger(form.servings) ||
      form.servings <= 0
    ) {
      return false;
    }

    if (
      form.totalPreparationMinutes === null ||
      !Number.isInteger(form.totalPreparationMinutes) ||
      form.totalPreparationMinutes <= 0
    ) {
      return false;
    }

    if (form.ingredients.length === 0) {
      return false;
    }

    if (
      !form.ingredients.every(
        (item: RecipeIngredientInput): boolean =>
          this.isIngredientValid(item)
      )
    ) {
      return false;
    }

    if (this.mode === 'edit') {
      return form.steps.every(
        (step: RecipeStep): boolean => this.isStepValid(step)
      );
    }

    if (
      form.mealTypeId === null ||
      form.dishTypeId === null ||
      form.dietTypeId === null
    ) {
      return false;
    }

    if (form.steps.length === 0) {
      return false;
    }

    return form.steps.every(
      (step: RecipeStep): boolean => this.isStepValid(step)
    );
  }

  submit(): void {
    this.submitted = true;

    if (this.disabled || !this.isValid()) {
      return;
    }

    this.formSubmit.emit(this.formData);
  }

  private updateForm(data: RecipeFormData): void {
    this.formData = data;
    this.formDataChange.emit(data);
  }
}