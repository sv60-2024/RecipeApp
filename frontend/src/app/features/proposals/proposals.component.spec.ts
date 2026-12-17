import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { CategoryProposalService } from '../../core/services/category-proposal.service';
import { InventoryService } from '../../core/services/inventory.service';
import { CategoryProposal } from '../../shared/models/category-proposal.model';
import { InventoryIngredient } from '../../shared/models/inventory.model';
import { ProposalsComponent } from './proposals.component';

const proposal = (id: number, overrides: Partial<CategoryProposal> = {}): CategoryProposal => ({
  id,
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
  ...overrides,
});

const rice: InventoryIngredient = {
  id: 1,
  name: 'Rice',
  category: null,
  unit: 'G',
  type: 'GENERIC',
};

describe('ProposalsComponent', () => {
  let fixture: ComponentFixture<ProposalsComponent>;
  const findMine = vi.fn();
  const create = vi.fn();

  const page = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    findMine.mockReset();
    create.mockReset();
    findMine.mockReturnValue(
      of([
        proposal(2, {
          status: 'ACCEPTED',
          resultCategory: 'Grains',
          adminComment: 'Good idea',
        }),
      ]),
    );

    TestBed.configureTestingModule({
      imports: [ProposalsComponent],
      providers: [
        { provide: CategoryProposalService, useValue: { findMine, create } },
        { provide: InventoryService, useValue: { searchIngredients: () => of([rice]) } },
      ],
    });
    fixture = TestBed.createComponent(ProposalsComponent);
    fixture.detectChanges();
  });

  it('should show my proposals with their status and decision', () => {
    const text = page().textContent ?? '';
    expect(text).toContain('Rice → Grains');
    expect(text).toContain('Accepted');
    expect(text).toContain('Good idea');
  });

  it('should not send a proposal without a selected ingredient', () => {
    fixture.componentInstance.form.controls.ingredient.setValue('Ri');
    fixture.componentInstance.form.controls.proposedName.setValue('Grains');

    fixture.componentInstance.submit();

    expect(create).not.toHaveBeenCalled();
  });

  it('should send the proposal and put it at the top of the list', () => {
    create.mockReturnValue(of(proposal(3, { proposedName: 'Cereals' })));
    const form = fixture.componentInstance.form;
    form.controls.ingredient.setValue(rice);
    form.controls.proposedName.setValue('  Cereals ');
    form.controls.explanation.setValue('Rice is a grain');

    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(create).toHaveBeenCalledWith({
      ingredientId: 1,
      proposedName: 'Cereals',
      explanation: 'Rice is a grain',
    });
    expect(fixture.componentInstance.proposals()[0].id).toBe(3);
    expect(page().textContent).toContain('Your proposal was sent');
  });

  it('should explain a duplicate proposal', () => {
    create.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const form = fixture.componentInstance.form;
    form.controls.ingredient.setValue(rice);
    form.controls.proposedName.setValue('Grains');

    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(page().textContent).toContain('already proposed');
  });
});
