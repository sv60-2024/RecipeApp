import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { RecipeOriginService } from './recipe-origin.service';

describe('RecipeOriginService', () => {
  const api = 'http://localhost:8080/api';
  let service: RecipeOriginService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RecipeOriginService);
    http = TestBed.inject(HttpTestingController);
    sessionStorage.setItem('auth_token', 'test-token');
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('auth_token');
  });

  it('should load the origin of a recipe', () => {
    service.get(3).subscribe();

    const request = http.expectOne(`${api}/recipes/3/origin`);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({});
  });

  it('should send the new origin of a recipe', () => {
    service.set(3, { country: 'Italija', region: '', city: 'Milano' }).subscribe();

    const request = http.expectOne(`${api}/recipes/3/origin`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ country: 'Italija', region: '', city: 'Milano' });
    request.flush({});
  });
});
