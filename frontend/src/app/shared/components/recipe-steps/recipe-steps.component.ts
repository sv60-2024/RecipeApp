import {
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  PreparationType,
  RecipeStep
} from '../../models/recipe-step.model';

import { PREPARATION_TYPES } from '../../models/preparation-types';

@Component({
  selector: 'app-recipe-steps',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recipe-steps.component.html',
  styleUrl: './recipe-steps.component.css'
})
export class RecipeStepsComponent {

  @Input() steps: RecipeStep[] = [];

  @Input() preparationTypes: PreparationType[] = PREPARATION_TYPES;

  @Input() disabled = false;

  @Output() stepsChange = new EventEmitter<RecipeStep[]>();

  addStep(): void {
    if (this.disabled) {
      return;
    }

    const newStep: RecipeStep = {
      title: '',
      explanation: '',
      preparationType: '',
      durationMinutes: null,
      photos: []
    };

    this.emitChanges([
      ...this.steps,
      newStep
    ]);
  }

  removeStep(index: number): void {
    if (this.disabled) {
      return;
    }

    const updatedSteps = this.steps.filter(
      (_, currentIndex) => currentIndex !== index
    );

    this.emitChanges(updatedSteps);
  }

  moveStepUp(index: number): void {
    if (
      this.disabled ||
      index <= 0 ||
      index >= this.steps.length
    ) {
      return;
    }

    const updatedSteps = [...this.steps];

    [
      updatedSteps[index - 1],
      updatedSteps[index]
    ] = [
      updatedSteps[index],
      updatedSteps[index - 1]
    ];

    this.emitChanges(updatedSteps);
  }

  moveStepDown(index: number): void {
    if (
      this.disabled ||
      index < 0 ||
      index >= this.steps.length - 1
    ) {
      return;
    }

    const updatedSteps = [...this.steps];

    [
      updatedSteps[index],
      updatedSteps[index + 1]
    ] = [
      updatedSteps[index + 1],
      updatedSteps[index]
    ];

    this.emitChanges(updatedSteps);
  }

  updateStep(
    index: number,
    field: keyof RecipeStep,
    value: RecipeStep[keyof RecipeStep]
  ): void {
    if (this.disabled) {
      return;
    }

    const step = this.steps[index];

    if (!step) {
      return;
    }

    if (field === 'title') {
      step.title = String(value ?? '');
    } else if (field === 'explanation') {
      step.explanation = String(value ?? '');
    } else if (field === 'preparationType') {
      step.preparationType = String(value ?? '');
    } else if (field === 'durationMinutes') {
      step.durationMinutes =
        value === null || value === ''
          ? null
          : Number(value);
    } else if (field === 'photos' && Array.isArray(value)) {
      step.photos = value as File[];
    }

    this.emitChanges([...this.steps]);
  }

  onPreparationTypeChange(
    index: number,
    value: string
  ): void {
    if (this.disabled) {
      return;
    }

    const step = this.steps[index];

    if (!step) {
      return;
    }

    const selectedType = this.preparationTypes.find(
      type => type.value === value
    );

    step.preparationType = value;

    if (selectedType && !selectedType.requiresDuration) {
      step.durationMinutes = null;
    }

    this.emitChanges([...this.steps]);
  }

  requiresDuration(typeValue: string): boolean {
    const type = this.preparationTypes.find(
      item => item.value === typeValue
    );

    return type?.requiresDuration ?? false;
  }

  isStepValid(step: RecipeStep): boolean {
    if (!step.title.trim()) {
      return false;
    }

    if (!step.explanation.trim()) {
      return false;
    }

    const type = this.preparationTypes.find(
      item => item.value === step.preparationType
    );

    if (!type) {
      return false;
    }

    if (type.requiresDuration) {
      return (
        step.durationMinutes !== null &&
        Number.isInteger(step.durationMinutes) &&
        step.durationMinutes > 0
      );
    }

    return true;
  }

  areAllStepsValid(): boolean {
    return this.steps.every(
      step => this.isStepValid(step)
    );
  }

  private emitChanges(steps: RecipeStep[]): void {
    this.steps = steps;
    this.stepsChange.emit(steps);
  }
}