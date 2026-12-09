import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RecipeOriginService } from '../../../core/services/recipe-origin.service';
import { RecipeOrigin } from '../../models/recipe-origin.model';

export interface RecipeOriginDialogData {
  recipeId: number;
  recipeName: string;
}

// Dijalog u kom autor navodi državu, region i/ili grad sa kojim povezuje recept.
// Deljen je, pa ga može otvoriti i mapa i (kasnije) forma za recept.
@Component({
  selector: 'app-recipe-origin-dialog',
  standalone: false,
  templateUrl: './recipe-origin-dialog.component.html',
  styleUrl: './recipe-origin-dialog.component.css',
})
export class RecipeOriginDialog implements OnInit {
  protected readonly data = inject<RecipeOriginDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<RecipeOriginDialog, RecipeOrigin>>(MatDialogRef);
  private readonly originService = inject(RecipeOriginService);

  protected readonly form = new FormGroup({
    country: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    region: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    city: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
  });

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    // Forma se otvara sa poreklom koje recept već ima.
    this.originService.get(this.data.recipeId).subscribe((origin) =>
      this.form.setValue({
        country: origin.country ?? '',
        region: origin.region ?? '',
        city: origin.city ?? '',
      }),
    );
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.originService.set(this.data.recipeId, this.form.getRawValue()).subscribe({
      next: (origin) => this.dialogRef.close(origin),
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(describeError(error));
      },
    });
  }
}

// Pretvara HTTP status sa backenda u poruku za autora.
function describeError(error: unknown): string {
  const status = error instanceof HttpErrorResponse ? error.status : 0;
  if (status === 400) {
    return 'Mesto nije pronađeno. Proveri nazive države, regiona i grada.';
  }
  if (status === 403) {
    return 'Poreklo može da menja samo autor recepta.';
  }
  if (status === 503) {
    return 'Servis za pronalaženje mesta trenutno ne radi. Pokušaj kasnije.';
  }
  return 'Poreklo nije sačuvano. Proveri da li backend radi i pokušaj ponovo.';
}
