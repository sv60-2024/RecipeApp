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

@Component({
  selector: 'app-recipe-steps',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recipe-steps.component.html',
  styleUrl: './recipe-steps.component.css'
})
export class RecipeStepsComponent {

  @Input() steps: RecipeStep[] = [];

  @Input() preparationTypes: PreparationType[] = [];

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

    this.emitChanges([...this.steps, newStep]);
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
    if (this.disabled || index <= 0 || index >= this.steps.length) {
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

    const updatedSteps = this.steps.map(
      (step, currentIndex) => {
        if (currentIndex !== index) {
          return step;
        }

        return {
          ...step,
          [field]: value
        };
      }
    );

    this.emitChanges(updatedSteps);
  }

  onPreparationTypeChange(index: number, value: string): void {
    if (this.disabled) {
      return;
    }

    const selectedType = this.preparationTypes.find(
      type => type.value === value
    );

    const updatedSteps = this.steps.map(
      (step, currentIndex) => {
        if (currentIndex !== index) {
          return step;
        }

        return {
          ...step,
          preparationType: value,
          durationMinutes: selectedType?.requiresDuration
            ? step.durationMinutes
            : null
        };
      }
    );

    this.emitChanges(updatedSteps);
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
        Number.isFinite(step.durationMinutes) &&
        step.durationMinutes > 0
      );
    }

    return true;
  }

  areAllStepsValid(): boolean {
    return this.steps.every(step => this.isStepValid(step));
  }

  private emitChanges(steps: RecipeStep[]): void {
    this.steps = steps;
    this.stepsChange.emit(steps);
  }
}