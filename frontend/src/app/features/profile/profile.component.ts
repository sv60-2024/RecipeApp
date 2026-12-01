import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, combineLatest, of } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';

import {
  UserProfile,
  UserProfileService
} from './user-profile.service';

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class Profile {

  private readonly route = inject(ActivatedRoute);
  private readonly profileService = inject(UserProfileService);

  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  isEditing = false;
  isSaving = false;
  errorMessage = '';

  editedRegion = '';
  editedBio = '';

  readonly profile$ = combineLatest([
    this.route.paramMap,
    this.refresh$
  ]).pipe(
    switchMap(([params]) => {

      this.isEditing = false;
      this.errorMessage = '';

      const username = params.get('username');

      const request = username
        ? this.profileService.getUserProfile(username)
        : this.profileService.getMyProfile();

      return request.pipe(
        catchError(() => {
          this.errorMessage = 'Failed to load profile.';
          return of(null);
        })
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

  getProfilePicture(profile: UserProfile): string {
    return profile.profilePictureUrl || 'profile-placeholder.svg';
  }

  startEditing(profile: UserProfile): void {

    if (!this.isOwnProfile(profile)) {
      return;
    }

    this.editedRegion = profile.region ?? '';
    this.editedBio = profile.bio ?? '';

    this.errorMessage = '';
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
    }).subscribe({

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

  cancelEditing(): void {
    this.isEditing = false;
    this.errorMessage = '';
  }
}