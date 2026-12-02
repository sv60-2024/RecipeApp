import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CatalogItem } from '../../shared/models/catalog-item.model';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  const api = 'http://localhost:8080/api';
  let service: CatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
    sessionStorage.setItem('auth_token', 'test-token');
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('auth_token');
  });

  it('should load a catalog with the saved token', () => {
    let items: CatalogItem[] = [];
    service.getAll('meal-types').subscribe((result) => (items = result));

    const request = http.expectOne(`${api}/catalogs/meal-types`);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush([{ id: 1, name: 'Doručak' }]);

    expect(items).toEqual([{ id: 1, name: 'Doručak' }]);
  });

  it('should send a new item to the admin endpoint', () => {
    service.create('allergens', { name: 'Gluten', description: 'Pšenica' }).subscribe();

    const request = http.expectOne(`${api}/admin/catalogs/allergens`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Gluten', description: 'Pšenica' });
    request.flush({ id: 1, name: 'Gluten', description: 'Pšenica' });
  });

  it('should update and delete an item by id', () => {
    service.update('meal-types', 3, { name: 'Večera' }).subscribe();
    const put = http.expectOne(`${api}/admin/catalogs/meal-types/3`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'Večera' });
    put.flush({ id: 3, name: 'Večera' });

    service.delete('meal-types', 3).subscribe();
    const remove = http.expectOne(`${api}/admin/catalogs/meal-types/3`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('should not send a token when nobody is logged in', () => {
    sessionStorage.removeItem('auth_token');
    service.getAll('allergens').subscribe();

    const request = http.expectOne(`${api}/catalogs/allergens`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });
});
