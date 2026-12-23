import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NotificationSocketService } from '../../core/services/notification-socket.service';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../shared/models/notification.model';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsComponent {
  private readonly notificationService = inject(NotificationService);
  private readonly socket = inject(NotificationSocketService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly error = signal('');

  readonly unread = computed(() => this.notifications().filter((item) => !item.read).length);

  constructor() {
    this.load();

    // Novo obaveštenje stiže preko WebSocketa i odmah se dodaje na vrh liste.
    this.socket.incoming$.pipe(takeUntilDestroyed()).subscribe((notification) => {
      this.notifications.update((items) =>
        items.some((item) => item.id === notification.id) ? items : [notification, ...items],
      );
    });
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.notificationService
      .findMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (notifications) => {
          this.notifications.set(notifications);
          this.loading.set(false);
          this.notificationService.unreadCount.set(this.unread());
        },
        error: () => {
          this.loading.set(false);
          this.loadFailed.set(true);
        },
      });
  }

  // Klik na obaveštenje: označi ga kao pročitano i otvori sadržaj na koji se odnosi.
  open(notification: AppNotification): void {
    if (!notification.read) {
      this.setRead(notification, true);
    }
    if (notification.link) {
      this.router.navigateByUrl(notification.link);
    }
  }

  toggleRead(notification: AppNotification): void {
    this.setRead(notification, !notification.read);
  }

  markAllRead(): void {
    this.error.set('');
    this.notificationService
      .markAllRead()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notifications.update((items) => items.map((item) => ({ ...item, read: true })));
          this.notificationService.unreadCount.set(0);
        },
        error: () => this.error.set('Notifications could not be updated. Please try again.'),
      });
  }

  private setRead(notification: AppNotification, read: boolean): void {
    this.error.set('');
    this.notificationService
      .markRead(notification.id, read)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.notifications.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.notificationService.unreadCount.set(this.unread());
        },
        error: () => this.error.set('The notification could not be updated. Please try again.'),
      });
  }
}
