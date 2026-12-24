import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of } from 'rxjs';

import { NotificationSocketService } from '../../core/services/notification-socket.service';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../shared/models/notification.model';
import { NotificationsComponent } from './notifications.component';

const notification = (id: number, overrides: Partial<AppNotification> = {}): AppNotification => ({
  id,
  type: 'CATEGORY_PROPOSAL_DECIDED',
  message: `Message ${id}`,
  link: '/proposals',
  createdAt: '2026-12-23T20:00:00Z',
  read: false,
  ...overrides,
});

describe('NotificationsComponent', () => {
  let fixture: ComponentFixture<NotificationsComponent>;
  const service = {
    findMine: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    unreadCount: { set: vi.fn() },
  };
  const navigateByUrl = vi.fn();
  const incoming = new Subject<AppNotification>();

  const page = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    Object.values(service).forEach((mock) => 'mockReset' in mock && mock.mockReset());
    service.unreadCount.set.mockReset();
    navigateByUrl.mockReset();
    service.findMine.mockReturnValue(of([notification(2), notification(1, { read: true })]));

    TestBed.configureTestingModule({
      imports: [NotificationsComponent],
      providers: [
        { provide: NotificationService, useValue: service },
        { provide: Router, useValue: { navigateByUrl } },
        { provide: NotificationSocketService, useValue: { incoming$: incoming.asObservable() } },
      ],
    });
    fixture = TestBed.createComponent(NotificationsComponent);
    await fixture.whenStable();
  });

  it('should show notifications in order and mark the unread ones', () => {
    const items = page().querySelectorAll('li');
    expect(items[0].textContent).toContain('Message 2');
    expect(items[0].classList).toContain('unread');
    expect(items[1].classList).not.toContain('unread');
    expect(service.unreadCount.set).toHaveBeenCalledWith(1);
  });

  it('should mark a notification as read and open its content', async () => {
    service.markRead.mockReturnValue(of(notification(2, { read: true })));

    (page().querySelector('li .open') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(service.markRead).toHaveBeenCalledWith(2, true);
    expect(navigateByUrl).toHaveBeenCalledWith('/proposals');
    expect(page().querySelectorAll('li.unread').length).toBe(0);
  });

  it('should mark a read notification as unread again', async () => {
    service.markRead.mockReturnValue(of(notification(1, { read: false })));

    (page().querySelectorAll('li .toggle')[1] as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(service.markRead).toHaveBeenCalledWith(1, false);
    expect(page().querySelectorAll('li.unread').length).toBe(2);
  });

  it('should mark all notifications as read', async () => {
    service.markAllRead.mockReturnValue(of(1));

    fixture.componentInstance.markAllRead();
    await fixture.whenStable();

    expect(page().querySelectorAll('li.unread').length).toBe(0);
    expect(service.unreadCount.set).toHaveBeenLastCalledWith(0);
  });

  it('should put a notification that arrives in real time at the top', async () => {
    incoming.next(notification(3, { message: 'Just arrived' }));
    await fixture.whenStable();

    const items = page().querySelectorAll('li');
    expect(items.length).toBe(3);
    expect(items[0].textContent).toContain('Just arrived');
  });
});
