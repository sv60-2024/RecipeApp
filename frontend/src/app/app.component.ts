import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { HomeSessionService } from './core/services/home-session.service';
import { NotificationRealtimeService } from './core/services/notification-realtime.service';
import { NotificationService } from './core/services/notification.service';
import { AppNotification } from './shared/models/notification.model';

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
  protected readonly realtime = inject(NotificationRealtimeService);
  private readonly router = inject(Router);

  constructor() {
    // Broj nepročitanih i obaveštenja u realnom vremenu dok je aplikacija otvorena.
    this.realtime.start();
  }

  get isLoggedIn(): boolean {
    return !!this.session.token && this.auth.role() !== null;
  }

  openAlert(notification: AppNotification): void {
    this.realtime.dismiss();
    if (notification.link) {
      this.router.navigateByUrl(notification.link);
    }
  }

  logout(): void {
    this.session.logout();
    this.router.navigate(['/home']);
  }
}
