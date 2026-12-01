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

  getMyProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(
      `${this.apiUrl}/me`,
      { headers: this.getHeaders() }
    );
  }

  getUserProfile(username: string): Observable<UserProfile> {
    return this.http.get<UserProfile>(
      `${this.apiUrl}/${encodeURIComponent(username)}`,
      { headers: this.getHeaders() }
    );
  }

  updateMyProfile(
    request: UpdateProfileRequest
  ): Observable<UserProfile> {
    return this.http.put<UserProfile>(
      `${this.apiUrl}/me`,
      request,
      { headers: this.getHeaders() }
    );
  }
}