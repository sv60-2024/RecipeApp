import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppNotification } from '../../shared/models/notification.model';
import { HomeSessionService } from './home-session.service';
import { NotificationSocketService } from './notification-socket.service';
import { NotificationService } from './notification.service';

// Koliko dugo je kratko upozorenje vidljivo.
const ALERT_DURATION_MS = 6000;

// Povezuje prijavu, WebSocket i broj nepročitanih, i drži kratko upozorenje o novom obaveštenju.
@Injectable({ providedIn: 'root' })
export class NotificationRealtimeService {
  private readonly session = inject(HomeSessionService);
  private readonly socket = inject(NotificationSocketService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private alertTimer: ReturnType<typeof setTimeout> | undefined;
  private started = false;

  // Obaveštenje koje se upravo prikazuje kao upozorenje (null = nema upozorenja).
  readonly alert = signal<AppNotification | null>(null);

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    // Prijava: učitaj broj i otvori vezu za tog korisnika. Odjava: zatvori vezu.
    this.session.tokenChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((token) => {
      this.socket.disconnect();
      this.dismiss();
      if (token) {
        this.notifications.refreshUnreadCount();
        this.socket.connect();
      } else {
        this.notifications.unreadCount.set(0);
      }
    });

    this.socket.incoming$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((notification) => this.show(notification));
  }

  dismiss(): void {
    clearTimeout(this.alertTimer);
    this.alert.set(null);
  }

  private show(notification: AppNotification): void {
    this.notifications.unreadCount.update((count) => count + 1);

    clearTimeout(this.alertTimer);
    this.alert.set(notification);
    this.alertTimer = setTimeout(() => this.alert.set(null), ALERT_DURATION_MS);
  }
}
