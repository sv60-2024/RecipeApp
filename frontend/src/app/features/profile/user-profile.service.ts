import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UserProfile {
  username: string;
  region: string;
  bio: string | null;
  profilePictureUrl: string | null;
  publishedRecipeCount: number;
}

export interface UpdateProfileRequest {
  region: string;
  bio: string;
}

export interface ProfilePictureResponse {
  profilePictureUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserProfileService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/users';

  private getHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('auth_token');

    return new HttpHeaders({
      Authorization: `Bearer ${token ?? ''}`
    });
  }

  // Prikaz sopstvenog profila
  getMyProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(
      `${this.apiUrl}/me`,
      { headers: this.getHeaders() }
    );
  }

  // Prikaz profila drugog korisnika
  getUserProfile(username: string): Observable<UserProfile> {
    return this.http.get<UserProfile>(
      `${this.apiUrl}/${encodeURIComponent(username)}`,
      { headers: this.getHeaders() }
    );
  }

  // Izmena sopstvenog profila
  updateMyProfile(
    request: UpdateProfileRequest
  ): Observable<UserProfile> {
    return this.http.put<UserProfile>(
      `${this.apiUrl}/me`,
      request,
      { headers: this.getHeaders() }
    );
  }

  // Postavljanje profilne slike
  uploadProfilePicture(file: File): Observable<ProfilePictureResponse> {

    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<ProfilePictureResponse>(
      `${this.apiUrl}/me/picture`,
      formData,
      { headers: this.getHeaders() }
    );
  }

  // Preuzimanje profilne slike
  getProfilePicture(username: string): Observable<Blob> {

    return this.http.get(
      `${this.apiUrl}/${encodeURIComponent(username)}/picture`,
      {
        headers: this.getHeaders(),
        responseType: 'blob'
      }
    );
  }
}