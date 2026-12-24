import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  const api = 'http://localhost:8080/api/notifications';
  let service: NotificationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NotificationService);
    http = TestBed.inject(HttpTestingController);
    sessionStorage.setItem('auth_token', 'test-token');
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('auth_token');
  });

  it('should load my notifications with the saved token', () => {
    service.findMine().subscribe();

    const request = http.expectOne(api);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush([]);
  });

  it('should keep the unread count for the menu', () => {
    service.refreshUnreadCount();

    http.expectOne(`${api}/unread-count`).flush({ count: 4 });
    expect(service.unreadCount()).toBe(4);
  });

  it('should mark one notification as read or unread', () => {
    service.markRead(7, false).subscribe();

    const request = http.expectOne(`${api}/7`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ read: false });
    request.flush({});
  });

  it('should mark all notifications as read', () => {
    let updated = 0;
    service.markAllRead().subscribe((result) => (updated = result));

    const request = http.expectOne(`${api}/read-all`);
    expect(request.request.method).toBe('POST');
    request.flush({ updated: 3 });
    expect(updated).toBe(3);
  });
});
