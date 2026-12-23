import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AppNotification } from '../../shared/models/notification.model';
import { HomeSessionService } from './home-session.service';

const API_URL = 'http://localhost:8080/api/notifications';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(HomeSessionService);

  // Broj nepročitanih obaveštenja; prikazuje se u meniju.
  readonly unreadCount = signal(0);

  findMine(): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(API_URL, { headers: this.session.headers() });
  }

  countUnread(): Observable<number> {
    return this.http
      .get<{ count: number }>(`${API_URL}/unread-count`, { headers: this.session.headers() })
      .pipe(map((result) => result.count));
  }

  refreshUnreadCount(): void {
    this.countUnread().subscribe({
      next: (count) => this.unreadCount.set(count),
      error: () => this.unreadCount.set(0),
    });
  }

  markRead(id: number, read: boolean): Observable<AppNotification> {
    return this.http.patch<AppNotification>(
      `${API_URL}/${id}`,
      { read },
      { headers: this.session.headers() },
    );
  }

  markAllRead(): Observable<number> {
    return this.http
      .post<{ updated: number }>(`${API_URL}/read-all`, null, { headers: this.session.headers() })
      .pipe(map((result) => result.updated));
  }
}
