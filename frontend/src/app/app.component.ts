import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { HomeSessionService } from './core/services/home-session.service';
import { NotificationService } from './core/services/notification.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.css'
})
export class App {
  protected readonly title = signal('recipe-app');
  protected readonly auth = inject(AuthService);
  protected readonly session = inject(HomeSessionService);
  protected readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  constructor() {
    // Posle prijave učitaj broj nepročitanih obaveštenja, a posle odjave ga obriši.
    this.session.tokenChanges$.pipe(takeUntilDestroyed()).subscribe((token) => {
      if (token) {
        this.notifications.refreshUnreadCount();
      } else {
        this.notifications.unreadCount.set(0);
      }
    });
  }

  get isLoggedIn(): boolean {
    return !!this.session.token && this.auth.role() !== null;
  }

  logout(): void {
    this.session.logout();
    this.router.navigate(['/home']);
  }
}
