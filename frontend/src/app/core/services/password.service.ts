import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { HomeSessionService } from './home-session.service';

@Injectable({
  providedIn: 'root'
})
export class PasswordService {

  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);

  private readonly apiUrl = 'http://localhost:8080/api/auth';

  changePassword(
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Observable<string> {

    const token = this.session.token;

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token ?? ''}`
    });

    return this.http.post(
      `${this.apiUrl}/change-password`,
      {
        currentPassword,
        newPassword,
        confirmPassword
      },
      {
        headers,
        responseType: 'text'
      }
    );
  }

  forgotPassword(email: string): Observable<string> {

    return this.http.post(
      `${this.apiUrl}/forgot-password`,
      { email },
      {
        responseType: 'text'
      }
    );
  }

  resetPassword(
    token: string,
    newPassword: string,
    confirmPassword: string
  ): Observable<string> {

    return this.http.post(
      `${this.apiUrl}/reset-password`,
      {
        token,
        newPassword,
        confirmPassword
      },
      {
        responseType: 'text'
      }
    );
  }
}