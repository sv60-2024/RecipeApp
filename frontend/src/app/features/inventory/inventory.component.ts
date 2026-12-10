import { AsyncPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { catchError, distinctUntilChanged, map, of, startWith, switchMap, timer } from 'rxjs';
import { InventoryService } from '../../core/services/inventory.service';
import { InventoryEntry, InventoryIngredient, InventoryUnit } from '../../shared/models/inventory.model';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [AsyncPipe, ReactiveFormsModule, MatAutocompleteModule],
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.css'
})
export class InventoryComponent {
  private readonly inventory = inject(InventoryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly units: Record<InventoryUnit, string> = { G: 'g', KG: 'kg', ML: 'ml', L: 'l', PIECE: 'piece' };
  readonly unitOptions = Object.entries(this.units);
  readonly form = new FormGroup({
    ingredient: new FormControl<InventoryIngredient | string | null>(null, (control: AbstractControl) =>
      typeof control.value === 'object' && control.value !== null ? null : { ingredientRequired: true }
    ),
    brand: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(255)] }),
    quantity: new FormControl<number | null>(null, [
      Validators.min(0.000001), Validators.max(9999999999999), Validators.pattern(/^\d+(\.\d{1,6})?$/)
    ]),
    unit: new FormControl<InventoryUnit | null>(null),
    expiresOn: new FormControl('', { nonNullable: true })
  });
  readonly matches$ = this.form.controls.ingredient.valueChanges.pipe(
    startWith(null),
    map(value => typeof value === 'string' ? value.trim() : value?.name ?? ''),
    distinctUntilChanged(),
    switchMap(name => timer(200).pipe(
      switchMap(() => this.inventory.searchIngredients(name)),
      map(ingredients => ({ ingredients, failed: false })),
      catchError(() => of({ ingredients: [], failed: true })),
      startWith(null)
    ))
  );

  readonly entries = signal<InventoryEntry[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  constructor() {
    this.loadInventory();
  }

  displayIngredient(value: InventoryIngredient | string | null): string {
    return typeof value === 'string' ? value : value?.name ?? '';
  }

  loadInventory(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.inventory.listEntries().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: entries => {
        this.entries.set(entries);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
      }
    });
  }

  edit(entry: InventoryEntry): void {
    this.error.set('');
    this.editingId.set(entry.id);
    this.form.reset({
      ingredient: entry.ingredient,
      brand: entry.brand ?? '',
      quantity: entry.quantity,
      unit: entry.unit,
      expiresOn: entry.expiresOn ?? ''
    });
  }

  resetForm(): void {
    this.editingId.set(null);
    this.error.set('');
    this.form.reset();
  }

  save(): void {
    this.form.markAllAsTouched();
    const { ingredient, brand, quantity, unit, expiresOn } = this.form.getRawValue();
    if (this.form.invalid || !ingredient || typeof ingredient === 'string' || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    const request = {
      ingredientId: ingredient.id,
      brand: brand.trim() || null,
      quantity,
      unit,
      expiresOn: expiresOn || null
    };
    const id = this.editingId();
    const result = id === null
      ? this.inventory.addEntry(request)
      : this.inventory.updateEntry(id, request);

    result.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: entry => {
        this.entries.update(entries => id === null
          ? [...entries, entry]
          : entries.map(existing => existing.id === id ? entry : existing));
        this.saving.set(false);
        this.resetForm();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('The ingredient could not be saved. Please try again.');
      }
    });
  }

  remove(entry: InventoryEntry): void {
    this.saving.set(true);
    this.error.set('');
    this.inventory.deleteEntry(entry.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.entries.update(entries => entries.filter(existing => existing.id !== entry.id));
        this.saving.set(false);
        if (this.editingId() === entry.id) this.resetForm();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('The ingredient could not be removed. Please try again.');
      }
    });
  }
}
