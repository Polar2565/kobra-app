import { Injectable, NgZone, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { RealtimeMessage } from '../models/kobra.models';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly ngZone = inject(NgZone);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  private globalSource: EventSource | null = null;
  private globalReconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly globalEvents$ = new Subject<RealtimeMessage>();

  readonly connected = signal<boolean>(false);

  connectGlobal(): Observable<RealtimeMessage> {
    if (!this.globalSource) {
      this.openGlobalStream();
    }
    return this.globalEvents$.asObservable();
  }

  private openGlobalStream(): void {
    const url = `${this.baseUrl}/api/events/stream`;
    const es = new EventSource(url);
    this.globalSource = es;

    es.onopen = () => {
      this.ngZone.run(() => this.connected.set(true));
    };

    const eventNames: Array<RealtimeMessage['event']> = [
      'connected',
      'pago_conciliado',
      'cliente_actualizado',
      'cobro_generado',
      'webhook_recibido',
    ];

    for (const evtName of eventNames) {
      es.addEventListener(evtName, (evt: Event) => {
        const msgEvent = evt as MessageEvent<string>;
        this.ngZone.run(() => {
          if (evtName === 'connected') {
            this.connected.set(true);
          }
          try {
            const parsed = JSON.parse(msgEvent.data) as RealtimeMessage;
            this.globalEvents$.next({ ...parsed, event: evtName });
          } catch {
            this.globalEvents$.next({ event: evtName });
          }
        });
      });
    }

    es.onerror = () => {
      this.ngZone.run(() => this.connected.set(false));
      es.close();
      this.globalSource = null;
      if (this.globalReconnectTimer) {
        clearTimeout(this.globalReconnectTimer);
      }
      this.globalReconnectTimer = setTimeout(() => {
        this.openGlobalStream();
      }, 2500);
    };
  }

  /**
   * Dedicated SSE stream scoped to a single member pass token (/mi-acceso/:token).
   * Automatically reconnects on network hiccups and cleans up on unsubscribe.
   */
  watchToken(token: string): Observable<RealtimeMessage> {
    return new Observable<RealtimeMessage>((observer) => {
      let source: EventSource | null = null;
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
      let closed = false;

      const connect = () => {
        if (closed) return;
        const url = `${this.baseUrl}/api/events/stream?token=${encodeURIComponent(token)}`;
        source = new EventSource(url);

        const names: Array<RealtimeMessage['event']> = [
          'connected',
          'pago_conciliado',
          'cliente_actualizado',
          'cobro_generado',
        ];

        for (const evtName of names) {
          source.addEventListener(evtName, (evt: Event) => {
            const msgEvent = evt as MessageEvent<string>;
            this.ngZone.run(() => {
              try {
                const parsed = JSON.parse(msgEvent.data) as RealtimeMessage;
                observer.next({ ...parsed, event: evtName });
              } catch {
                observer.next({ event: evtName });
              }
            });
          });
        }

        source.onerror = () => {
          source?.close();
          source = null;
          if (!closed) {
            reconnectTimer = setTimeout(connect, 2000);
          }
        };
      };

      connect();

      return () => {
        closed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        source?.close();
      };
    });
  }
}
