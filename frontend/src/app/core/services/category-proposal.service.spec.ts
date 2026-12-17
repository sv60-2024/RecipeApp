import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CategoryProposalService } from './category-proposal.service';

describe('CategoryProposalService', () => {
  const api = 'http://localhost:8080/api';
  let service: CategoryProposalService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CategoryProposalService);
    http = TestBed.inject(HttpTestingController);
    sessionStorage.setItem('auth_token', 'test-token');
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('auth_token');
  });

  it('should send a proposal with the saved token', () => {
    service.create({ ingredientId: 5, proposedName: 'Pečurke', explanation: '' }).subscribe();

    const request = http.expectOne(`${api}/category-proposals`);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(request.request.body).toEqual({
      ingredientId: 5,
      proposedName: 'Pečurke',
      explanation: '',
    });
    request.flush({});
  });

  it('should load my proposals and all proposals', () => {
    service.findMine().subscribe();
    http.expectOne(`${api}/category-proposals/mine`).flush([]);

    service.findAll().subscribe();
    http.expectOne(`${api}/admin/category-proposals`).flush([]);
  });

  it('should return only the number of pending proposals', () => {
    let count = 0;
    service.countPending().subscribe((result) => (count = result));

    http.expectOne(`${api}/admin/category-proposals/pending-count`).flush({ count: 3 });
    expect(count).toBe(3);
  });

  it('should keep the pending count for the admin tab', () => {
    service.refreshPendingCount();

    http.expectOne(`${api}/admin/category-proposals/pending-count`).flush({ count: 2 });
    expect(service.pendingCount()).toBe(2);
  });

  it('should send each decision to its own endpoint', () => {
    service.accept(1, { categoryName: 'Pečurke' }).subscribe();
    const accept = http.expectOne(`${api}/admin/category-proposals/1/accept`);
    expect(accept.request.method).toBe('POST');
    expect(accept.request.body).toEqual({ categoryName: 'Pečurke' });
    accept.flush({});

    service.reclassify(2, { categoryId: 7 }).subscribe();
    http.expectOne(`${api}/admin/category-proposals/2/reclassify`).flush({});

    service.reject(3, { comment: 'Već postoji' }).subscribe();
    http.expectOne(`${api}/admin/category-proposals/3/reject`).flush({});
  });
});
