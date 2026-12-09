import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { RecipeOriginService } from '../../../core/services/recipe-origin.service';
import { RecipeOrigin } from '../../models/recipe-origin.model';
import { SharedModule } from '../../shared.module';
import { RecipeOriginDialog } from './recipe-origin-dialog.component';

describe('RecipeOriginDialog', () => {
  let fixture: ComponentFixture<RecipeOriginDialog>;
  const get = vi.fn();
  const set = vi.fn();
  const close = vi.fn();

  const page = () => fixture.nativeElement as HTMLElement;
  const input = (name: string) =>
    page().querySelector(`input[formcontrolname="${name}"]`) as HTMLInputElement;

  const milano: RecipeOrigin = {
    recipeId: 3,
    country: 'Italija',
    region: null,
    city: 'Milano',
    latitude: 45.46,
    longitude: 9.19,
  };

  beforeEach(async () => {
    get.mockReset().mockReturnValue(of(milano));
    set.mockReset();
    close.mockReset();
    TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [
        { provide: RecipeOriginService, useValue: { get, set } },
        { provide: MAT_DIALOG_DATA, useValue: { recipeId: 3, recipeName: 'Rižoto' } },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    fixture = TestBed.createComponent(RecipeOriginDialog);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should open with the current origin of the recipe', () => {
    expect(get).toHaveBeenCalledWith(3);
    expect(input('country').value).toBe('Italija');
    expect(input('region').value).toBe('');
    expect(input('city').value).toBe('Milano');
  });

  it('should save the origin and close with the result', () => {
    set.mockReturnValue(of(milano));
    input('city').value = 'Venecija';
    input('city').dispatchEvent(new Event('input'));
    (page().querySelector('button[type=submit]') as HTMLElement).click();

    expect(set).toHaveBeenCalledWith(3, { country: 'Italija', region: '', city: 'Venecija' });
    expect(close).toHaveBeenCalledWith(milano);
  });

  it('should explain when the place cannot be found', async () => {
    set.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400 })));
    (page().querySelector('button[type=submit]') as HTMLElement).click();
    await fixture.whenStable();

    expect(page().querySelector('.error')?.textContent).toContain('Mesto nije pronađeno');
    expect(close).not.toHaveBeenCalled();
  });
});
