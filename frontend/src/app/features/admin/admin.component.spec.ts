import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';

import { Admin } from './admin.component';
import { AdminModule } from './admin.module';

describe('Admin', () => {
  let component: Admin;
  let fixture: ComponentFixture<Admin>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), AdminModule],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Admin);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show how many proposals are waiting', async () => {
    http
      .expectOne('http://localhost:8080/api/admin/category-proposals/pending-count')
      .flush({ count: 4 });
    await fixture.whenStable();

    const tab = (fixture.nativeElement as HTMLElement).querySelector('.pending-badge');
    expect(tab?.textContent?.trim()).toBe('4');
  });
});
