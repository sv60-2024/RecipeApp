import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RecipeService } from './recipe.service';
import { InventoryService } from './inventory.service';
import { HomeSessionService } from './home-session.service';

describe('Home HTTP services', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    sessionStorage.clear();
    localStorage.clear();
  });
  it('loads public endpoints without attaching a session token', () => {
    sessionStorage.setItem('auth_token', 'token');
    for (const view of ['popular', 'latest'] as const) {
      TestBed.inject(RecipeService).getHomeRecipes(view).subscribe();
      const req = http.expectOne(`http://localhost:8080/api/home/${view}`);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({ recipes: [], ratingMonth: null });
    }
  });
  it('uses the current session token for both private endpoints', () => {
    sessionStorage.setItem('auth_token', 'token');
    TestBed.inject(RecipeService).getHomeRecipes('cookable').subscribe();
    TestBed.inject(InventoryService).getAvailableIngredients().subscribe();
    for (const path of ['cookable', 'inventory']) {
      const req = http.expectOne(`http://localhost:8080/api/home/${path}`);
      expect(req.request.headers.get('Authorization')).toBe('Bearer token');
      expect(req.request.params.has('username')).toBe(false);
      req.flush(path === 'inventory' ? [] : { recipes: [], ratingMonth: null });
    }
  });
  it('reuses login API and profile token key and removes credentials on logout', () => {
    const session = TestBed.inject(HomeSessionService);
    session.login('marko', 'password').subscribe();
    const req = http.expectOne('http://localhost:8080/api/auth/login');
    expect(req.request.body).toEqual({ usernameOrEmail: 'marko', password: 'password' });
    req.flush({ token: 'token', username: 'marko', role: 'USER' });
    expect(sessionStorage.getItem('auth_token')).toBe('token');
    expect(sessionStorage.getItem('auth_username')).toBe('marko');
    session.logout();
    expect(session.token).toBeNull();
    expect(session.username).toBeNull();
  });
});
