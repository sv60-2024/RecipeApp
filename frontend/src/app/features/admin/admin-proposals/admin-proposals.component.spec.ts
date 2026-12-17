import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../core/services/catalog.service';
import { CategoryProposalService } from '../../../core/services/category-proposal.service';
import { CategoryProposal } from '../../../shared/models/category-proposal.model';
import { AdminModule } from '../admin.module';
import { AdminProposalsComponent } from './admin-proposals.component';

const proposal = (id: number, overrides: Partial<CategoryProposal> = {}): CategoryProposal => ({
  id,
  ingredientId: id,
  ingredientName: 'Rice',
  currentCategory: null,
  proposedName: 'Grains',
  explanation: 'Rice is a grain',
  proposer: 'marko',
  status: 'PENDING',
  resultCategory: null,
  adminComment: null,
  createdAt: '2026-12-17T08:00:00Z',
  decidedAt: null,
  ...overrides,
});

describe('AdminProposalsComponent', () => {
  let fixture: ComponentFixture<AdminProposalsComponent>;
  const service = {
    findAll: vi.fn(),
    accept: vi.fn(),
    reclassify: vi.fn(),
    reject: vi.fn(),
    refreshPendingCount: vi.fn(),
  };
  const getAll = vi.fn();

  const page = () => fixture.nativeElement as HTMLElement;

  // Dijalog se ne otvara stvarno, nego odmah "vraća" zadatu odluku.
  const answerDialog = (result: unknown) =>
    vi
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({ afterClosed: () => of(result) } as MatDialogRef<unknown>);

  beforeEach(async () => {
    Object.values(service).forEach((mock) => mock.mockReset());
    getAll.mockReset();
    service.findAll.mockReturnValue(
      of([
        proposal(1),
        proposal(2, {
          ingredientName: 'Basil',
          proposedName: 'Herbs',
          status: 'RECLASSIFIED',
          resultCategory: 'Spices',
        }),
      ]),
    );

    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), AdminModule],
      providers: [
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: CategoryProposalService, useValue: service },
        { provide: CatalogService, useValue: { getAll } },
      ],
    });
    fixture = TestBed.createComponent(AdminProposalsComponent);
    await fixture.whenStable();
  });

  it('should list pending proposals with decisions and decided ones in the table', () => {
    const text = page().textContent ?? '';
    expect(text).toContain('Rice → Grains');
    expect(page().querySelector('[aria-label="Accept Grains"]')).toBeTruthy();
    expect(text).toContain('Basil');
    expect(text).toContain('Moved to another category');
  });

  it('should accept a proposal and refresh the pending count', async () => {
    answerDialog({ categoryName: 'Grains', comment: '' });
    service.accept.mockReturnValue(
      of(proposal(1, { status: 'ACCEPTED', resultCategory: 'Grains' })),
    );

    (page().querySelector('[aria-label="Accept Grains"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(service.accept).toHaveBeenCalledWith(1, { categoryName: 'Grains', comment: '' });
    expect(fixture.componentInstance.pending().length).toBe(0);
    expect(service.refreshPendingCount).toHaveBeenCalled();
    expect(page().textContent).toContain('Decision saved');
  });

  it('should load categories before choosing another one', async () => {
    getAll.mockReturnValue(of([{ id: 7, name: 'Spices' }]));
    const open = answerDialog({ categoryId: 7, comment: 'Better fit' });
    service.reclassify.mockReturnValue(of(proposal(1, { status: 'RECLASSIFIED' })));

    fixture.componentInstance.decide(proposal(1), 'reclassify');
    await fixture.whenStable();

    expect(getAll).toHaveBeenCalledWith('ingredient-categories');
    expect(open.mock.calls[0][1]?.data).toEqual(
      expect.objectContaining({ categories: [{ id: 7, name: 'Spices' }] }),
    );
    expect(service.reclassify).toHaveBeenCalledWith(1, { categoryId: 7, comment: 'Better fit' });
  });

  it('should not send anything when the dialog is cancelled', () => {
    answerDialog(undefined);

    fixture.componentInstance.decide(proposal(1), 'reject');

    expect(service.reject).not.toHaveBeenCalled();
  });

  it('should explain when the proposal was already decided', async () => {
    answerDialog({ comment: '' });
    service.reject.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));

    fixture.componentInstance.decide(proposal(1), 'reject');
    await fixture.whenStable();

    expect(page().textContent).toContain('already been decided');
    expect(service.findAll).toHaveBeenCalledTimes(2);
  });
});
