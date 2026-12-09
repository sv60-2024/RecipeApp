import { TestBed } from '@angular/core/testing';

import { RecipeMap } from './map.component';
import { MapModule } from './map.module';

describe('RecipeMap', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MapModule] });
  });

  it('should create a Leaflet map', () => {
    const fixture = TestBed.createComponent(RecipeMap);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.map.leaflet-container')).not.toBeNull();
    fixture.destroy();
  });
});
