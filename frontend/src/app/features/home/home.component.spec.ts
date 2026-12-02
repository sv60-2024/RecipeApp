import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { RecipeService } from '../../core/services/recipe.service';
import { InventoryService } from '../../core/services/inventory.service';
import { HomeSessionService } from '../../core/services/home-session.service';
import { HomePageResponse } from '../../shared/models/recipe.model';
import { Home } from './home.component';

describe('Home API integration', () => {
  const response: HomePageResponse = {
    ratingMonth: '2026-11-01',
    recipes: [
      {
        recipe: {
          id: 1,
          name: 'From server',
          description: 'Soup',
          author: 'Andrej',
          preparationMinutes: 20,
          servings: 2,
          publishedAt: '2026-11-01T12:00:00Z',
          ingredients: [],
        },
        averageRating: 4.5,
        ratingCount: 2,
      },
    ],
  };
  let recipes: { getHomeRecipes: ReturnType<typeof vi.fn> };
  let inventory: { getAvailableIngredients: ReturnType<typeof vi.fn> };
  let session: {
    token: string | null;
    username: string | null;
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  beforeEach(() => {
    recipes = { getHomeRecipes: vi.fn(() => of(response)) };
    inventory = { getAvailableIngredients: vi.fn(() => of([])) };
    session = { token: null, username: null, login: vi.fn(() => of({})), logout: vi.fn() };
    TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [Home],
      providers: [
        { provide: RecipeService, useValue: recipes },
        { provide: InventoryService, useValue: inventory },
        { provide: HomeSessionService, useValue: session },
      ],
    });
  });
  async function render() {
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    return {
      page,
      fixture,
      select: async (label: string) => {
        Array.from(page.querySelectorAll('button'))
          .find((b) => b.textContent?.trim() === label)!
          .click();
        await fixture.whenStable();
      },
    };
  }
  it('defaults to Popular and renders the server rating month and score without inventory requests', async () => {
    const { page } = await render();
    expect(recipes.getHomeRecipes).toHaveBeenCalledWith('popular');
    expect(inventory.getAvailableIngredients).not.toHaveBeenCalled();
    expect(page.textContent).toContain('November 2026');
    expect(page.textContent).toContain('From server');
    expect(page.textContent).toContain('4.5 / 5');
  });
  it('requests each selected API view and only fetches stock for Can cook', async () => {
    const { select } = await render();
    await select('Latest');
    expect(recipes.getHomeRecipes).toHaveBeenLastCalledWith('latest');
    expect(inventory.getAvailableIngredients).not.toHaveBeenCalled();
    await select('Can cook');
    expect(recipes.getHomeRecipes).toHaveBeenLastCalledWith('cookable');
    expect(inventory.getAvailableIngredients).toHaveBeenCalledTimes(1);
  });
  it('preserves the order returned by the API', async () => {
    recipes.getHomeRecipes.mockReturnValue(
      of({
        ...response,
        recipes: [
          response.recipes[0],
          {
            ...response.recipes[0],
            recipe: { ...response.recipes[0].recipe, id: 2, name: 'Second' },
            averageRating: 5,
          },
        ],
      }),
    );
    const { page } = await render();
    expect(Array.from(page.querySelectorAll('h4'), (h) => h.textContent)).toEqual([
      'From server',
      'Second',
    ]);
  });
  it('shows empty state', async () => {
    recipes.getHomeRecipes.mockReturnValue(of({ recipes: [], ratingMonth: null }));
    expect((await render()).page.textContent).toContain('No recipes were rated');
  });
  it('shows loading while awaiting API', async () => {
    recipes.getHomeRecipes.mockReturnValue(new Subject<HomePageResponse>());
    expect((await render()).page.querySelector('[role="status"]')?.textContent).toContain(
      'Loading',
    );
  });
  it('lets the user retry a network failure', async () => {
    recipes.getHomeRecipes.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );
    const { page, select } = await render();
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    await select('Try again');
    expect(page.textContent).toContain('From server');
  });
  it('offers sign in on 401 and reloads private data after successful login', async () => {
    const { page, fixture, select } = await render();
    recipes.getHomeRecipes.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );
    await select('Can cook');
    expect(page.querySelector('form')).not.toBeNull();
    const inputs = page.querySelectorAll('input');
    inputs[0].value = 'marko';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'secret';
    inputs[1].dispatchEvent(new Event('input'));
    await fixture.whenStable();
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(session.login).toHaveBeenCalledWith('marko', 'secret');
    expect(page.querySelector('.recipe-card')).not.toBeNull();
  });
  it('displays a failed login and clears the password', async () => {
    const { page, fixture, select } = await render();
    recipes.getHomeRecipes.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );
    session.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    await select('Can cook');
    const inputs = page.querySelectorAll('input');
    inputs[0].value = 'marko';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'bad';
    inputs[1].dispatchEvent(new Event('input'));
    await fixture.whenStable();
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(page.textContent).toContain('Incorrect username/email or password.');
    expect(inputs[1].value).toBe('');
  });
  it('cancels an unfinished login when leaving the page', async () => {
    const { page, fixture, select } = await render();
    const pendingLogin = new Subject();
    session.login.mockReturnValue(pendingLogin);
    recipes.getHomeRecipes.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );
    await select('Can cook');
    const inputs = page.querySelectorAll('input');
    inputs[0].value = 'marko';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'password';
    inputs[1].dispatchEvent(new Event('input'));
    await fixture.whenStable();
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(pendingLogin.observed).toBe(true);
    fixture.destroy();
    expect(pendingLogin.observed).toBe(false);
  });

  it('inventory failure does not prevent returning to Latest', async () => {
    const { page, select } = await render();
    inventory.getAvailableIngredients.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await select('Can cook');
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    await select('Latest');
    expect(page.querySelector('.recipe-card')).not.toBeNull();
  });
});
