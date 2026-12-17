import { Component, inject } from '@angular/core';
import { CategoryProposalService } from '../../core/services/category-proposal.service';
import { ADMIN_CATALOGS } from './admin-catalogs';

@Component({
  selector: 'app-admin',
  standalone: false,
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class Admin {
  private readonly proposalService = inject(CategoryProposalService);

  protected readonly catalogs = ADMIN_CATALOGS;

  // Broj predloga koji čekaju odluku (obaveštenje za administratora na tabu).
  protected readonly pendingCount = this.proposalService.pendingCount;

  constructor() {
    this.proposalService.refreshPendingCount();
  }
}
