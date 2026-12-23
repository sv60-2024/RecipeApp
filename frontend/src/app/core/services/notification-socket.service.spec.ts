import { TestBed } from '@angular/core/testing';
import { Client, IMessage } from '@stomp/stompjs';

import { NotificationSocketService } from './notification-socket.service';

describe('NotificationSocketService', () => {
  let service: NotificationSocketService;
  let fakeClient: {
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    subscribe: ReturnType<typeof vi.fn>;
    onConnect?: () => void;
    onStompError?: () => void;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationSocketService);
    fakeClient = { activate: vi.fn(), deactivate: vi.fn(), subscribe: vi.fn() };
    vi.spyOn(service as unknown as { createClient: () => Client }, 'createClient').mockReturnValue(
      fakeClient as unknown as Client,
    );
  });

  afterEach(() => sessionStorage.removeItem('auth_token'));

  it('should subscribe to my notifications once connected', () => {
    service.connect();
    fakeClient.onConnect?.();

    expect(fakeClient.activate).toHaveBeenCalledTimes(1);
    expect(fakeClient.subscribe.mock.calls[0][0]).toBe('/user/queue/notifications');
  });

  it('should pass every received notification on', () => {
    const received: unknown[] = [];
    service.incoming$.subscribe((notification) => received.push(notification));
    service.connect();
    fakeClient.onConnect?.();

    const onMessage = fakeClient.subscribe.mock.calls[0][1] as (message: IMessage) => void;
    onMessage({ body: '{"id":5,"message":"Hello"}' } as IMessage);

    expect(received).toEqual([{ id: 5, message: 'Hello' }]);
  });

  it('should open only one connection and close it on disconnect', () => {
    service.connect();
    service.connect();
    service.disconnect();

    expect(fakeClient.activate).toHaveBeenCalledTimes(1);
    expect(fakeClient.deactivate).toHaveBeenCalledTimes(1);
  });

  it('should stop when the server rejects the connection', () => {
    service.connect();
    fakeClient.onStompError?.();

    expect(fakeClient.deactivate).toHaveBeenCalledTimes(1);
  });

  it('should send the current token when connecting', () => {
    vi.restoreAllMocks();
    sessionStorage.setItem('auth_token', 'fresh-token');
    const client = (service as unknown as { createClient: () => Client }).createClient();

    client.beforeConnect(client);

    expect(client.brokerURL).toBe('ws://localhost:8080/ws');
    expect(client.connectHeaders).toEqual({ Authorization: 'Bearer fresh-token' });
  });
});
