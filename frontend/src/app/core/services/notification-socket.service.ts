import { Injectable, inject } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import { Subject } from 'rxjs';
import { AppNotification } from '../../shared/models/notification.model';
import { HomeSessionService } from './home-session.service';

const SOCKET_URL = 'ws://localhost:8080/ws';
const NOTIFICATIONS_QUEUE = '/user/queue/notifications';

// WebSocket (STOMP) veza sa backendom: preko nje stižu nova obaveštenja.
@Injectable({ providedIn: 'root' })
export class NotificationSocketService {
  private readonly session = inject(HomeSessionService);
  private readonly incomingSubject = new Subject<AppNotification>();
  private client: Client | null = null;

  // Svako novo obaveštenje koje stigne dok je aplikacija otvorena.
  readonly incoming$ = this.incomingSubject.asObservable();

  connect(): void {
    if (this.client) {
      return;
    }

    const client = this.createClient();
    client.onConnect = () => {
      client.subscribe(NOTIFICATIONS_QUEUE, (message) => this.receive(message));
    };
    // Server je odbio vezu (npr. token je istekao): ne pokušavaj ponovo sa istim tokenom.
    client.onStompError = () => this.disconnect();
    client.activate();
    this.client = client;
  }

  disconnect(): void {
    this.client?.deactivate();
    this.client = null;
  }

  protected createClient(): Client {
    return new Client({
      brokerURL: SOCKET_URL,
      // Ako veza pukne (npr. backend se restartuje), pokušaj ponovo posle 5 sekundi.
      reconnectDelay: 5000,
      // Token se čita pri svakom povezivanju, pa se uvek koristi trenutni.
      beforeConnect: (client) => {
        client.connectHeaders = { Authorization: `Bearer ${this.session.token ?? ''}` };
      },
    });
  }

  private receive(message: IMessage): void {
    try {
      this.incomingSubject.next(JSON.parse(message.body) as AppNotification);
    } catch {
      // Poruka koja nije ispravan JSON se preskače.
    }
  }
}
