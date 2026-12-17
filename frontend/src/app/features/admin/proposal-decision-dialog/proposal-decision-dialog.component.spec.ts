import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { CategoryProposal } from '../../../shared/models/category-proposal.model';
import { AdminModule } from '../admin.module';
import { DecisionAction, ProposalDecisionDialog } from './proposal-decision-dialog.component';

const proposal: CategoryProposal = {
  id: 1,
  ingredientId: 1,
  ingredientName: 'Rice',
  currentCategory: null,
  proposedName: 'Grains',
  explanation: null,
  proposer: 'marko',
  status: 'PENDING',
  resultCategory: null,
  adminComment: null,
  createdAt: '2026-12-17T08:00:00Z',
  decidedAt: null,
};

describe('ProposalDecisionDialog', () => {
  const close = vi.fn();

  const open = (action: DecisionAction) => {
    close.mockReset();
    TestBed.configureTestingModule({
      imports: [AdminModule],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { action, proposal, categories: [] } },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    const fixture = TestBed.createComponent(ProposalDecisionDialog);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('should accept with the proposed name filled in', () => {
    const dialog = open('accept');

    dialog.save();

    expect(close).toHaveBeenCalledWith({ categoryName: 'Grains', comment: '' });
  });

  it('should require a category when choosing another one', () => {
    const dialog = open('reclassify');

    dialog.save();
    expect(close).not.toHaveBeenCalled();

    dialog['form'].controls.categoryId.setValue(7);
    dialog['form'].controls.comment.setValue(' Better fit ');
    dialog.save();
    expect(close).toHaveBeenCalledWith({ categoryId: 7, comment: 'Better fit' });
  });

  it('should reject with only a comment', () => {
    const dialog = open('reject');
    dialog['form'].controls.comment.setValue('Already exists');

    dialog.save();

    expect(close).toHaveBeenCalledWith({ comment: 'Already exists' });
  });
});
