import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';
import { AuthService, Role } from '../auth/auth.service';

interface LoginResponse {
  token: string;
  username: string;
  role: Role;
}

@Injectable({ providedIn: 'root' })
export class HomeSessionService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly tokenSubject =
    new BehaviorSubject<string | null>(this.token);

  readonly tokenChanges$ = this.tokenSubject.asObservable();

  get token(): string | null {
    return sessionStorage.getItem('auth_token');
  }

  get username(): string | null {
    return sessionStorage.getItem('auth_username');
  }

  login(usernameOrEmail: string, password: string) {
    return this.http
      .post<LoginResponse>(
        'http://localhost:8080/api/auth/login',
        { usernameOrEmail, password }
      )
      .pipe(
        tap((result) => {
          sessionStorage.setItem('auth_token', result.token);
          sessionStorage.setItem('auth_username', result.username);

          this.auth.setRole(result.role);
          this.tokenSubject.next(result.token);
        })
      );
  }

  logout(): void {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_username');

    this.auth.setRole(null);
    this.tokenSubject.next(null);
  }

  headers(): Record<string, string> {
    return this.token
      ? { Authorization: `Bearer ${this.token}` }
      : {};
  }
}