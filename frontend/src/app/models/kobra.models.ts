export type EstatusCliente = 'Activo' | 'Por vencer' | 'Vencido';

export interface Cobro {
  id: number;
  cliente_id: number;
  monto: string | number;
  concepto: string;
  estatus: 'Pendiente' | 'Pagado' | 'Expirado' | 'Cancelado';
  pey_codi_qr_id: string | null;
  pey_transaction_id: string | null;
  num_ref: string | null;
  folio_rastreo: string | null;
  qr_payload: string | null;
  qr_image_data: string | null;
  modo_simulacion: boolean;
  expires_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface Cliente {
  id: number;
  nombre: string;
  email: string | null;
  telefono: string | null;
  plan_servicio: string;
  monto: string | number;
  fecha_corte: string;
  estatus: EstatusCliente;
  access_token: string;
  created_at: string;
  updated_at: string;
  cobro_pendiente: Cobro | null;
}

export interface AccesoCliente {
  cliente_id: number;
  nombre: string;
  plan_servicio: string;
  monto: string | number;
  fecha_corte: string;
  estatus: EstatusCliente;
  access_token: string;
  pass_qr_image: string;
  cobro_pendiente: Cobro | null;
  ultimo_folio_rastreo: string | null;
  ultima_conciliacion: string | null;
}

export interface DashboardSummary {
  clientes_activos: number;
  clientes_por_vencer: number;
  clientes_vencidos: number;
  monto_por_cobrar: string | number;
  total_cobrado: string | number;
  cobros_conciliados: number;
  ahorro_comisiones_estimado: string | number;
  pey_configurado: boolean;
}

export interface LiveFeedEvent {
  id: number;
  tipo: string;
  cliente_nombre: string;
  monto: string | number | null;
  folio_rastreo: string | null;
  webhook_verificado: boolean;
  estatus_evento: 'conciliado' | 'rechazado' | 'vencimiento';
  created_at: string;
  isNew?: boolean;
}

export interface WebhookLog {
  id: number;
  webhook_id: string | null;
  event_type: string | null;
  cliente_id: number | null;
  cliente_nombre: string | null;
  cobro_id: number | null;
  monto: string | number | null;
  folio_rastreo: string | null;
  firma_valida: boolean;
  http_status: number;
  error_detail: string | null;
  headers_json: Record<string, unknown> | null;
  payload_json: Record<string, unknown> | null;
  created_at: string;
}

export interface RealtimeMessage {
  event: 'connected' | 'pago_conciliado' | 'cliente_actualizado' | 'cobro_generado' | 'webhook_recibido';
  timestamp?: string;
  [key: string]: unknown;
}

export interface ActividadCRM {
  id: number;
  cliente_id: number;
  cliente_nombre: string;
  tipo_evento: string;
  descripcion: string;
  created_at: string;
}

export interface SimularWebhookDemoResponse {
  status: string;
  conciliado: boolean;
  firma_valida: boolean;
  cliente_id: number;
  fecha_corte: string;
  folio_rastreo: string;
  webhook_signature: string;
}
