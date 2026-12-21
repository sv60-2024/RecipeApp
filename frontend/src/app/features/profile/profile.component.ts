import { Component, DestroyRef, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, combineLatest, of } from 'rxjs';
import {
  catchError,
  map,
  shareReplay,
  startWith,
  switchMap,
  tap
} from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  UserProfile,
  UserProfileService
} from './user-profile.service';

import { ProfileRecipeService } from './profile-recipe.service';
import { RecipeSummary } from '../../shared/models/recipe.model';

interface ProfileRecipesState {
  recipes: RecipeSummary[];
  loading: boolean;
  error: string;
}

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class Profile implements OnDestroy {

  private readonly route = inject(ActivatedRoute);
  private readonly profileService = inject(UserProfileService);
  private readonly profileRecipeService = inject(ProfileRecipeService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  private readonly placeholderPicture = '/profile-placeholder.svg';

  isEditing = false;
  isSaving = false;
  isUploadingPicture = false;

  errorMessage = '';
  pictureErrorMessage = '';

  editedRegion = '';
  editedBio = '';

  profilePictureUrl = this.placeholderPicture;

  private objectUrl: string | null = null;

  readonly profile$ = combineLatest([
    this.route.paramMap,
    this.refresh$
  ]).pipe(
    switchMap(([params]) => {
      this.isEditing = false;
      this.errorMessage = '';
      this.pictureErrorMessage = '';

      const username = params.get('username');

      const request = username
        ? this.profileService.getUserProfile(username)
        : this.profileService.getMyProfile();

      return request.pipe(
        tap(profile => {
          this.loadProfilePicture(profile);
        }),
        catchError(() => {
          this.errorMessage = 'Failed to load profile.';
          this.clearProfilePicture();
          return of(null);
        })
      );
    }),
    shareReplay({
      bufferSize: 1,
      refCount: true
    })
  );

  readonly recipes$ = this.profile$.pipe(
    switchMap(profile => {
      if (!profile) {
        return of<ProfileRecipesState>({
          recipes: [],
          loading: false,
          error: ''
        });
      }

      return this.profileRecipeService
        .getRecipesByAuthor(profile.username)
        .pipe(
          map(recipes => ({
            recipes,
            loading: false,
            error: ''
          })),
          startWith<ProfileRecipesState>({
            recipes: [],
            loading: true,
            error: ''
          }),
          catchError(() =>
            of<ProfileRecipesState>({
              recipes: [],
              loading: false,
              error: 'Failed to load recipes.'
            })
          )
        );
    })
  );

  private getCurrentUsername(): string | null {
    const token = sessionStorage.getItem('auth_token');

    if (!token) {
      return null;
    }

    try {
      const payload = token.split('.')[1];

      const base64 = payload
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const data = JSON.parse(atob(base64));

      return typeof data.sub === 'string'
        ? data.sub
        : null;
    } catch {
      return null;
    }
  }

  isOwnProfile(profile: UserProfile): boolean {
    return profile.username === this.getCurrentUsername();
  }

  private clearProfilePicture(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }

    this.profilePictureUrl = this.placeholderPicture;
  }

  private loadProfilePicture(profile: UserProfile): void {
    this.clearProfilePicture();

    if (!profile.profilePictureUrl) {
      return;
    }

    this.profileService.getProfilePicture(profile.username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob: Blob) => {
          this.clearProfilePicture();

          this.objectUrl = URL.createObjectURL(blob);
          this.profilePictureUrl = this.objectUrl;
        },
        error: () => {
          this.clearProfilePicture();
        }
      });
  }

  getProfilePicture(profile: UserProfile): string {
    return this.profilePictureUrl;
  }

  startEditing(profile: UserProfile): void {
    if (!this.isOwnProfile(profile)) {
      return;
    }

    this.editedRegion = profile.region ?? '';
    this.editedBio = profile.bio ?? '';

    this.errorMessage = '';
    this.pictureErrorMessage = '';

    this.isEditing = true;
  }

  saveChanges(): void {
    const region = this.editedRegion.trim();
    const bio = this.editedBio.trim();

    if (!region) {
      this.errorMessage = 'Region cannot be empty.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';

    this.profileService.updateMyProfile({
      region,
      bio
    }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.isSaving = false;
        this.isEditing = false;
        this.refresh$.next();
      },
      error: () => {
        this.isSaving = false;
        this.errorMessage = 'Failed to save profile changes.';
      }
    });
  }

  onPictureSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.pictureErrorMessage = '';

    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      this.pictureErrorMessage = 'Only JPG and PNG images are allowed.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.pictureErrorMessage = 'Maximum file size is 5 MB.';
      input.value = '';
      return;
    }

    this.isUploadingPicture = true;

    this.profileService.uploadProfilePicture(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isUploadingPicture = false;
          this.refresh$.next();
        },
        error: () => {
          this.isUploadingPicture = false;
          this.pictureErrorMessage =
            'Failed to upload profile picture.';
        }
      });

    input.value = '';
  }

  cancelEditing(): void {
    this.isEditing = false;
    this.errorMessage = '';
    this.pictureErrorMessage = '';
  }

  ngOnDestroy(): void {
    this.clearProfilePicture();
  }
}