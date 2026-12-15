import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { HomeSessionService } from './home-session.service';

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

@Injectable({
  providedIn: 'root'
})
export class AdminUserService {

  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);
  private readonly apiUrl = 'http://localhost:8080/api/admin/users';

  getAllUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(this.apiUrl, {
      headers: this.session.headers()
    });
  }

  promoteUser(id: number): Observable<AdminUser> {
    return this.http.patch<AdminUser>(
      `${this.apiUrl}/${id}/promote`,
      {},
      { headers: this.session.headers() }
    );
  }
}