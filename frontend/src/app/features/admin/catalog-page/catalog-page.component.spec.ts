import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { Router, RouterModule } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { throwError } from 'rxjs';

import { CatalogService } from '../../../core/services/catalog.service';
import { InMemoryCatalogService } from '../../../core/services/in-memory-catalog.service';
import { AdminModule } from '../admin.module';

describe('CatalogPage', () => {
  let harness: RouterTestingHarness;

  const page = () => harness.routeNativeElement as HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), AdminModule],
      providers: [
        // Bez animacija dijalog se zatvara odmah, pa test ne mora da čeka.
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        // Testovi ne zovu pravi backend, nego koriste podatke u memoriji.
        { provide: CatalogService, useClass: InMemoryCatalogService },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('should open the first catalog by default', async () => {
    await harness.navigateByUrl('/');
    expect(TestBed.inject(Router).url).toBe('/meal-types');
    expect(page().textContent).toContain('Doručak');
  });

  it('should show a tab for every catalog', async () => {
    await harness.navigateByUrl('/');
    expect(page().querySelectorAll('a[mat-tab-link]').length).toBe(5);
  });

  it('should add a new item through the form', async () => {
    await harness.navigateByUrl('/meal-types');
    (page().querySelector('.add-button') as HTMLElement).click();
    await harness.fixture.whenStable();

    const input = document.querySelector('mat-dialog-container input') as HTMLInputElement;
    input.value = 'Užina';
    input.dispatchEvent(new Event('input'));
    (document.querySelector('mat-dialog-container button[type=submit]') as HTMLElement).click();
    await harness.fixture.whenStable();

    const search = page().querySelector('.search input') as HTMLInputElement;
    search.value = 'uzina';
    search.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
    expect(page().querySelectorAll('tr[mat-row]').length).toBe(1);
    expect(page().textContent).toContain('Užina');
  });

  it('should keep the item when the edit form is cancelled', async () => {
    await harness.navigateByUrl('/meal-types');
    (page().querySelector('button[aria-label="Izmeni"]') as HTMLElement).click();
    await harness.fixture.whenStable();

    const cancel = Array.from(document.querySelectorAll('mat-dialog-container button')).find(
      (button) => button.textContent?.trim() === 'Otkaži',
    ) as HTMLElement;
    cancel.click();
    await harness.fixture.whenStable();

    const firstName = page().querySelector('tr[mat-row] td.mat-column-name')?.textContent?.trim();
    expect(firstName).toBe('Doručak');
    expect(page().querySelectorAll('tr[mat-row]').length).toBe(5);
  });

  it('should ask for a description when adding an allergen', async () => {
    await harness.navigateByUrl('/allergens');
    (page().querySelector('.add-button') as HTMLElement).click();
    await harness.fixture.whenStable();
    expect(document.querySelector('mat-dialog-container textarea')).not.toBeNull();
  });

  it('should open the form with the proposed name and add the category', async () => {
    await harness.navigateByUrl('/ingredient-categories?proposal=Pečurke');
    await harness.fixture.whenStable();

    const input = document.querySelector('mat-dialog-container input') as HTMLInputElement;
    expect(input.value).toBe('Pečurke');
    expect(TestBed.inject(Router).url).toBe('/ingredient-categories');

    (document.querySelector('mat-dialog-container button[type=submit]') as HTMLElement).click();
    await harness.fixture.whenStable();
    expect(page().querySelector('.mat-mdc-paginator-range-label')?.textContent).toContain('of 9');
  });

  it('should show allergens with their description', async () => {
    await harness.navigateByUrl('/allergens');
    expect(page().textContent).toContain('Gluten');
    expect(page().textContent).toContain('Opis');
  });

  it('should show a message when the list cannot be loaded', async () => {
    vi.spyOn(TestBed.inject(CatalogService), 'getAll').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );
    await harness.navigateByUrl('/meal-types');
    expect(page().querySelector('.error')?.textContent).toContain('Lista nije učitana');
  });

  it('should show a message when the server rejects a change', async () => {
    vi.spyOn(TestBed.inject(CatalogService), 'delete').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409 })),
    );
    await harness.navigateByUrl('/meal-types');
    (page().querySelector('button[aria-label="Obriši"]') as HTMLElement).click();
    await harness.fixture.whenStable();

    const confirm = Array.from(document.querySelectorAll('mat-dialog-container button')).find(
      (button) => button.textContent?.trim() === 'Obriši',
    ) as HTMLElement;
    confirm.click();
    await harness.fixture.whenStable();

    expect(page().querySelector('.error')?.textContent).toContain('Nije sačuvano');
    expect(page().textContent).toContain('Doručak');
  });
});
