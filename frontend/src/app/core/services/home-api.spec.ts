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

  it('uses authenticated catalog and inventory endpoints for personal entries', () => {
    sessionStorage.setItem('auth_token', 'token');
    const inventory = TestBed.inject(InventoryService);
    const api = 'http://localhost:8080/api';
    const entry = { ingredientId: 3, brand: null, quantity: null, unit: null, expiresOn: null };

    inventory.searchIngredients('milk').subscribe();
    const search = http.expectOne(`${api}/ingredients?name=milk`);
    expect(search.request.headers.get('Authorization')).toBe('Bearer token');
    search.flush([{ id: 3, name: 'Milk' }]);

    inventory.listEntries().subscribe();
    const list = http.expectOne({ method: 'GET', url: `${api}/inventory` });
    expect(list.request.headers.get('Authorization')).toBe('Bearer token');
    list.flush([]);

    inventory.addEntry(entry).subscribe();
    const add = http.expectOne({ method: 'POST', url: `${api}/inventory` });
    expect(add.request.headers.get('Authorization')).toBe('Bearer token');
    expect(add.request.body).toEqual(entry);
    add.flush({ id: 4 });

    inventory.updateEntry(4, { ...entry, brand: 'Dairy' }).subscribe();
    const update = http.expectOne({ method: 'PUT', url: `${api}/inventory/4` });
    expect(update.request.headers.get('Authorization')).toBe('Bearer token');
    expect(update.request.body.brand).toBe('Dairy');
    update.flush({ id: 4 });

    inventory.deleteEntry(4).subscribe();
    const remove = http.expectOne({ method: 'DELETE', url: `${api}/inventory/4` });
    expect(remove.request.headers.get('Authorization')).toBe('Bearer token');
    remove.flush(null, { status: 204, statusText: 'No Content' });
  });
});
