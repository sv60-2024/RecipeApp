import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject } from 'rxjs';

import { AppNotification } from '../../shared/models/notification.model';
import { HomeSessionService } from './home-session.service';
import { NotificationRealtimeService } from './notification-realtime.service';
import { NotificationSocketService } from './notification-socket.service';
import { NotificationService } from './notification.service';

const arrived: AppNotification = {
  id: 9,
  type: 'CATEGORY_PROPOSAL_DECIDED',
  message: 'Your proposal was accepted',
  link: '/proposals',
  createdAt: '2026-12-23T20:00:00Z',
  read: false,
};

describe('NotificationRealtimeService', () => {
  const tokenChanges = new BehaviorSubject<string | null>(null);
  const incoming = new Subject<AppNotification>();
  const socket = { connect: vi.fn(), disconnect: vi.fn(), incoming$: incoming.asObservable() };
  const notifications = { unreadCount: signal(0), refreshUnreadCount: vi.fn() };
  let service: NotificationRealtimeService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    tokenChanges.next(null);
    notifications.unreadCount.set(0);
    TestBed.configureTestingModule({
      providers: [
        { provide: HomeSessionService, useValue: { tokenChanges$: tokenChanges.asObservable() } },
        { provide: NotificationSocketService, useValue: socket },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    service = TestBed.inject(NotificationRealtimeService);
    service.start();
  });

  afterEach(() => vi.useRealTimers());

  it('should connect after login and disconnect after logout', () => {
    tokenChanges.next('token');
    expect(notifications.refreshUnreadCount).toHaveBeenCalled();
    expect(socket.connect).toHaveBeenCalledTimes(1);

    tokenChanges.next(null);
    expect(socket.disconnect).toHaveBeenCalled();
    expect(notifications.unreadCount()).toBe(0);
  });

  it('should count a new notification and show a short alert', () => {
    notifications.unreadCount.set(2);

    incoming.next(arrived);

    expect(notifications.unreadCount()).toBe(3);
    expect(service.alert()).toEqual(arrived);

    vi.advanceTimersByTime(6000);
    expect(service.alert()).toBeNull();
  });

  it('should hide the alert when dismissed', () => {
    incoming.next(arrived);

    service.dismiss();

    expect(service.alert()).toBeNull();
  });
});
