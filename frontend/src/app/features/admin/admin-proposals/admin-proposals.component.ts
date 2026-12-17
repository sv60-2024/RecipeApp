import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { Observable, filter, of, switchMap, tap } from 'rxjs';
import { CatalogService } from '../../../core/services/catalog.service';
import { CategoryProposalService } from '../../../core/services/category-proposal.service';
import { TableColumn } from '../../../shared/components/data-table/data-table.component';
import {
  CategoryProposal,
  PROPOSAL_STATUS_LABELS,
  ProposalDecision,
} from '../../../shared/models/category-proposal.model';
import {
  DecisionAction,
  ProposalDecisionDialog,
  ProposalDecisionDialogData,
} from '../proposal-decision-dialog/proposal-decision-dialog.component';

// Red tabele sa već odlučenim predlozima.
interface DecidedRow {
  id: number;
  ingredient: string;
  proposed: string;
  proposer: string;
  status: string;
  result: string;
}

@Component({
  selector: 'app-admin-proposals',
  standalone: false,
  templateUrl: './admin-proposals.component.html',
  styleUrl: './admin-proposals.component.css',
})
export class AdminProposalsComponent {
  private readonly proposalService = inject(CategoryProposalService);
  private readonly catalogService = inject(CatalogService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly proposals = signal<CategoryProposal[]>([]);
  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly busyId = signal<number | null>(null);
  readonly error = signal('');
  readonly success = signal('');

  readonly pending = computed(() =>
    this.proposals().filter((proposal) => proposal.status === 'PENDING'),
  );

  readonly decidedRows = computed<DecidedRow[]>(() =>
    this.proposals()
      .filter((proposal) => proposal.status !== 'PENDING')
      .map((proposal) => ({
        id: proposal.id,
        ingredient: proposal.ingredientName,
        proposed: proposal.proposedName,
        proposer: proposal.proposer,
        status: PROPOSAL_STATUS_LABELS[proposal.status],
        result: proposal.resultCategory ?? '—',
      })),
  );

  readonly decidedColumns: TableColumn<DecidedRow>[] = [
    { key: 'ingredient', header: 'Ingredient', sortable: true },
    { key: 'proposed', header: 'Proposed', sortable: true },
    { key: 'proposer', header: 'User', sortable: true },
    { key: 'status', header: 'Decision', sortable: true },
    { key: 'result', header: 'Category now', sortable: true },
  ];

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.proposalService
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (proposals) => {
          this.proposals.set(proposals);
          this.loading.set(false);
          this.proposalService.refreshPendingCount();
        },
        error: () => {
          this.loading.set(false);
          this.loadFailed.set(true);
        },
      });
  }

  decide(proposal: CategoryProposal, action: DecisionAction): void {
    this.error.set('');
    this.success.set('');

    // Kategorije se učitavaju samo kad treba izabrati postojeću.
    const categories$ =
      action === 'reclassify' ? this.catalogService.getAll('ingredient-categories') : of([]);

    categories$
      .pipe(
        switchMap((categories) =>
          this.dialog
            .open<ProposalDecisionDialog, ProposalDecisionDialogData, ProposalDecision>(
              ProposalDecisionDialog,
              { data: { action, proposal, categories }, width: '520px' },
            )
            .afterClosed(),
        ),
        // Zatvoren dijalog bez odluke ne šalje ništa.
        filter((decision): decision is ProposalDecision => !!decision),
        tap(() => this.busyId.set(proposal.id)),
        switchMap((decision) => this.send(action, proposal.id, decision)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.proposals.update((proposals) =>
            proposals.map((existing) => (existing.id === updated.id ? updated : existing)),
          );
          this.busyId.set(null);
          this.success.set(
            `Decision saved: ${updated.ingredientName} → ${PROPOSAL_STATUS_LABELS[updated.status]}.`,
          );
          this.proposalService.refreshPendingCount();
        },
        error: (error: HttpErrorResponse) => {
          this.busyId.set(null);
          this.error.set(this.errorMessage(error));
          // Ako je neko drugi već odlučio, lista se osvežava.
          if (error.status === 409) {
            this.load();
          }
        },
      });
  }

  private send(
    action: DecisionAction,
    id: number,
    decision: ProposalDecision,
  ): Observable<CategoryProposal> {
    switch (action) {
      case 'accept':
        return this.proposalService.accept(id, decision);
      case 'reclassify':
        return this.proposalService.reclassify(id, decision);
      case 'reject':
        return this.proposalService.reject(id, decision);
    }
  }

  private errorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 409:
        return 'This proposal has already been decided.';
      case 404:
        return 'The proposal or the chosen category no longer exists.';
      case 400:
        return 'Check the entered data and try again.';
      default:
        return 'The decision could not be saved. Please try again.';
    }
  }
}
