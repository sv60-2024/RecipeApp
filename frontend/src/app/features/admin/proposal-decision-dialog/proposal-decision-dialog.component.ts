import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CategoryProposal, ProposalDecision } from '../../../shared/models/category-proposal.model';
import { CatalogItem } from '../../../shared/models/catalog-item.model';

export type DecisionAction = 'accept' | 'reclassify' | 'reject';

export interface ProposalDecisionDialogData {
  action: DecisionAction;
  proposal: CategoryProposal;
  // Postojeće kategorije, potrebne samo za "druga kategorija".
  categories: CatalogItem[];
}

const TITLES: Record<DecisionAction, string> = {
  accept: 'Accept proposal',
  reclassify: 'Choose another category',
  reject: 'Reject proposal',
};

const CONFIRM_LABELS: Record<DecisionAction, string> = {
  accept: 'Accept',
  reclassify: 'Move ingredient',
  reject: 'Reject',
};

@Component({
  selector: 'app-proposal-decision-dialog',
  standalone: false,
  templateUrl: './proposal-decision-dialog.component.html',
  // Isti izgled kao dijalog za stavke kataloga.
  styleUrl: '../catalog-item-dialog/catalog-item-dialog.component.css',
})
export class ProposalDecisionDialog {
  protected readonly data = inject<ProposalDecisionDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<ProposalDecisionDialog, ProposalDecision>>(MatDialogRef);

  protected readonly title = TITLES[this.data.action];
  protected readonly confirmLabel = CONFIRM_LABELS[this.data.action];

  // Svaka odluka proverava samo svoje polje; komentar je uvek opcion.
  protected readonly form = new FormGroup({
    categoryName: new FormControl(this.data.proposal.proposedName, {
      nonNullable: true,
      validators:
        this.data.action === 'accept'
          ? [Validators.required, Validators.maxLength(50), Validators.pattern(/\S/)]
          : [],
    }),
    categoryId: new FormControl<number | null>(
      null,
      this.data.action === 'reclassify' ? Validators.required : null,
    ),
    comment: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { categoryName, categoryId, comment } = this.form.getRawValue();
    const decision: ProposalDecision = { comment: comment.trim() };
    if (this.data.action === 'accept') {
      decision.categoryName = categoryName.trim();
    }
    if (this.data.action === 'reclassify' && categoryId !== null) {
      decision.categoryId = categoryId;
    }
    this.dialogRef.close(decision);
  }
}
