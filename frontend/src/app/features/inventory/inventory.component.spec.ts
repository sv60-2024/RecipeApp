import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { InventoryComponent } from './inventory.component';

describe('Personal ingredient inventory', () => {
  it('searches the catalog and renders add, edit and remove responses', async () => {
    TestBed.configureTestingModule({
      imports: [InventoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(InventoryComponent);
    const page: HTMLElement = fixture.nativeElement;
    const api = 'http://localhost:8080/api';
    const ingredient = { id: 5, name: 'Milk', category: null, type: 'GENERIC', unit: 'ML' };
    const entry = { id: 1, ingredient, brand: null, quantity: null, unit: null, expiresOn: null };

    await fixture.whenStable();
    expect(page.textContent).toContain('Loading your ingredients');
    http.expectOne({ method: 'GET', url: `${api}/inventory` }).flush([]);
    await fixture.whenStable();
    expect(page.textContent).toContain('Your inventory is empty.');

    const field = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatAutocompleteHarness);
    await field.focus();
    await field.enterText('milk');
    await vi.waitFor(() => http.expectOne(`${api}/ingredients?name=milk`).flush([ingredient]));
    await field.selectOption({ text: 'Milk' });
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    const add = http.expectOne({ method: 'POST', url: `${api}/inventory` });
    expect(add.request.body).toEqual({
      ingredientId: 5, brand: null, quantity: null, unit: null, expiresOn: null
    });
    add.flush(entry);
    await fixture.whenStable();
    expect(page.querySelector('.entry-list')?.textContent).toContain('Milk');

    page.querySelector<HTMLButtonElement>('button[aria-label="Edit Milk"]')!.click();
    const brand = page.querySelector<HTMLInputElement>('input[formControlName=brand]')!;
    brand.value = 'Dairy';
    brand.dispatchEvent(new Event('input', { bubbles: true }));
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    const edit = http.expectOne({ method: 'PUT', url: `${api}/inventory/1` });
    expect(edit.request.body.brand).toBe('Dairy');
    edit.flush({ ...entry, brand: 'Dairy' });
    await fixture.whenStable();
    expect(page.querySelector('.entry-list')?.textContent).toContain('Dairy');

    page.querySelector<HTMLButtonElement>('button[aria-label="Remove Milk"]')!.click();
    http.expectOne({ method: 'DELETE', url: `${api}/inventory/1` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    expect(page.textContent).toContain('Your inventory is empty.');
    http.verify({ ignoreCancelled: true });
  });
});
