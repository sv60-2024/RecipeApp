import { AsyncPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { catchError, distinctUntilChanged, map, of, startWith, switchMap, timer } from 'rxjs';
import { CategoryProposalService } from '../../core/services/category-proposal.service';
import { InventoryService } from '../../core/services/inventory.service';
import {
  CategoryProposal,
  PROPOSAL_STATUS_LABELS,
} from '../../shared/models/category-proposal.model';
import { InventoryIngredient } from '../../shared/models/inventory.model';

@Component({
  selector: 'app-proposals',
  standalone: true,
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule, MatAutocompleteModule],
  templateUrl: './proposals.component.html',
  styleUrl: './proposals.component.css',
})
export class ProposalsComponent {
  private readonly proposalService = inject(CategoryProposalService);
  private readonly inventory = inject(InventoryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusLabels = PROPOSAL_STATUS_LABELS;

  // Namirnica mora biti izabrana sa liste (objekat), ne samo otkucana.
  readonly form = new FormGroup({
    ingredient: new FormControl<InventoryIngredient | string | null>(
      null,
      (control: AbstractControl) =>
        typeof control.value === 'object' && control.value !== null
          ? null
          : { ingredientRequired: true },
    ),
    proposedName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50)],
    }),
    explanation: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  // Pretraga namirnica dok korisnik kuca (pauza 200 ms između zahteva).
  readonly matches$ = this.form.controls.ingredient.valueChanges.pipe(
    startWith(null),
    map((value) => (typeof value === 'string' ? value.trim() : (value?.name ?? ''))),
    distinctUntilChanged(),
    switchMap((name) =>
      timer(200).pipe(
        switchMap(() => this.inventory.searchIngredients(name)),
        map((ingredients) => ({ ingredients, failed: false })),
        catchError(() => of({ ingredients: [], failed: true })),
        startWith(null),
      ),
    ),
  );

  readonly proposals = signal<CategoryProposal[]>([]);
  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  constructor() {
    this.loadProposals();
  }

  displayIngredient(value: InventoryIngredient | string | null): string {
    return typeof value === 'string' ? value : (value?.name ?? '');
  }

  // Trenutna kategorija izabrane namirnice, da korisnik vidi šta menja.
  selectedCategory(): string | null {
    const value = this.form.controls.ingredient.value;
    if (typeof value !== 'object' || value === null) return null;
    return value.category ?? 'No category';
  }

  loadProposals(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.proposalService
      .findMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (proposals) => {
          this.proposals.set(proposals);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.loadFailed.set(true);
        },
      });
  }

  submit(): void {
    this.form.markAllAsTouched();
    const { ingredient, proposedName, explanation } = this.form.getRawValue();
    if (this.form.invalid || !ingredient || typeof ingredient === 'string' || this.saving()) {
      return;
    }
    if (!proposedName.trim()) {
      this.form.controls.proposedName.setErrors({ required: true });
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.proposalService
      .create({
        ingredientId: ingredient.id,
        proposedName: proposedName.trim(),
        explanation: explanation.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (proposal) => {
          // Novi predlog ide na vrh liste, kao i na backendu.
          this.proposals.update((proposals) => [proposal, ...proposals]);
          this.saving.set(false);
          this.success.set('Your proposal was sent. The administrator will review it.');
          this.form.reset();
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(this.errorMessage(error));
        },
      });
  }

  private errorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 409:
        return 'This category is already proposed for this ingredient and is waiting for a decision.';
      case 404:
        return 'The selected ingredient no longer exists.';
      case 400:
        return 'Check the entered data and try again.';
      default:
        return 'The proposal could not be sent. Please try again.';
    }
  }
}
