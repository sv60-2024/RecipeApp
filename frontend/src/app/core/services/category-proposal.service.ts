import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  CategoryProposal,
  CategoryProposalRequest,
  ProposalDecision,
} from '../../shared/models/category-proposal.model';
import { HomeSessionService } from './home-session.service';

const API_URL = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class CategoryProposalService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);

  // Broj predloga koji čekaju odluku; prikazuje se na admin tabu.
  readonly pendingCount = signal(0);

  // ---------- Korisnik ----------

  create(request: CategoryProposalRequest): Observable<CategoryProposal> {
    return this.http.post<CategoryProposal>(`${API_URL}/category-proposals`, request, {
      headers: this.session.headers(),
    });
  }

  findMine(): Observable<CategoryProposal[]> {
    return this.http.get<CategoryProposal[]>(`${API_URL}/category-proposals/mine`, {
      headers: this.session.headers(),
    });
  }

  // ---------- Administrator ----------

  findAll(): Observable<CategoryProposal[]> {
    return this.http.get<CategoryProposal[]>(`${API_URL}/admin/category-proposals`, {
      headers: this.session.headers(),
    });
  }

  countPending(): Observable<number> {
    return this.http
      .get<{ count: number }>(`${API_URL}/admin/category-proposals/pending-count`, {
        headers: this.session.headers(),
      })
      .pipe(map((result) => result.count));
  }

  refreshPendingCount(): void {
    this.countPending().subscribe({
      next: (count) => this.pendingCount.set(count),
      error: () => this.pendingCount.set(0),
    });
  }

  accept(id: number, decision: ProposalDecision): Observable<CategoryProposal> {
    return this.decide(id, 'accept', decision);
  }

  reclassify(id: number, decision: ProposalDecision): Observable<CategoryProposal> {
    return this.decide(id, 'reclassify', decision);
  }

  reject(id: number, decision: ProposalDecision): Observable<CategoryProposal> {
    return this.decide(id, 'reject', decision);
  }

  private decide(
    id: number,
    action: 'accept' | 'reclassify' | 'reject',
    decision: ProposalDecision,
  ): Observable<CategoryProposal> {
    return this.http.post<CategoryProposal>(
      `${API_URL}/admin/category-proposals/${id}/${action}`,
      decision,
      { headers: this.session.headers() },
    );
  }
}
