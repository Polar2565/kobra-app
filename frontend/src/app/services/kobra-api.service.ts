import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AccesoCliente,
  ActividadCRM,
  Cliente,
  Cobro,
  DashboardSummary,
  LiveFeedEvent,
  SimularWebhookDemoResponse,
  WebhookLog,
} from '../models/kobra.models';

@Injectable({ providedIn: 'root' })
export class KobraApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  getDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.baseUrl}/api/dashboard/summary`);
  }

  getDashboardFeed(): Observable<LiveFeedEvent[]> {
    return this.http.get<LiveFeedEvent[]>(`${this.baseUrl}/api/dashboard/feed`);
  }

  getClientes(estatus?: string, q?: string): Observable<Cliente[]> {
    let params = new HttpParams();
    if (estatus && estatus !== 'Todos') {
      params = params.set('estatus', estatus);
    }
    if (q && q.trim()) {
      params = params.set('q', q.trim());
    }
    return this.http.get<Cliente[]>(`${this.baseUrl}/api/clientes`, { params });
  }

  simularVencimiento(clienteId: number): Observable<Cliente> {
    return this.http.post<Cliente>(
      `${this.baseUrl}/api/clientes/${clienteId}/simular-vencimiento`,
      {}
    );
  }

  generarCobroCodi(
    clienteId: number,
    options?: { monto?: number; concepto?: string }
  ): Observable<Cobro> {
    return this.http.post<Cobro>(
      `${this.baseUrl}/api/clientes/${clienteId}/generar-cobro`,
      options ?? {}
    );
  }

  getAccesoCliente(token: string): Observable<AccesoCliente> {
    return this.http.get<AccesoCliente>(
      `${this.baseUrl}/api/acceso/${encodeURIComponent(token)}`
    );
  }

  getBitacora(): Observable<WebhookLog[]> {
    return this.http.get<WebhookLog[]>(`${this.baseUrl}/api/bitacora`);
  }

  getActividadCRM(): Observable<ActividadCRM[]> {
    return this.http.get<ActividadCRM[]>(`${this.baseUrl}/api/dashboard/actividad`);
  }

  simularWebhookDemo(payload?: {
    cliente_id?: number;
    codi_qr_id?: string;
  }): Observable<SimularWebhookDemoResponse> {
    return this.http.post<SimularWebhookDemoResponse>(
      `${this.baseUrl}/api/webhooks/simular-demo`,
      payload ?? {}
    );
  }
}
