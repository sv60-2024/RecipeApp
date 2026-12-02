import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';

import { Profile } from './profile.component';
import { UserProfileService } from './user-profile.service';

describe('Profile', () => {
  let component: Profile;
  let fixture: ComponentFixture<Profile>;
  const profileService = {
    getMyProfile: vi.fn(() =>
      of({
        username: 'marko',
        region: 'Novi Sad',
        bio: 'Test profile',
        profilePictureUrl: null,
        publishedRecipeCount: 0,
      }),
    ),
  };

  beforeEach(async () => {
    profileService.getMyProfile.mockClear();
    await TestBed.configureTestingModule({
      declarations: [Profile],
      imports: [CommonModule],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
        { provide: UserProfileService, useValue: profileService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and load the current user profile', () => {
    expect(component).toBeTruthy();
    expect(profileService.getMyProfile).toHaveBeenCalledTimes(1);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('marko');
  });
});
