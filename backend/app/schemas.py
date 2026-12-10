from datetime import date, datetime
from decimal import Decimal
from typing import Any
from pydantic import BaseModel, ConfigDict, Field


class CobroOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cliente_id: int
    monto: Decimal
    concepto: str
    estatus: str
    pey_codi_qr_id: str | None = None
    pey_transaction_id: str | None = None
    num_ref: str | None = None
    folio_rastreo: str | None = None
    qr_payload: str | None = None
    qr_image_data: str | None = None
    modo_simulacion: bool = False
    expires_at: datetime | None = None
    paid_at: datetime | None = None
    created_at: datetime


class ClienteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    email: str | None = None
    telefono: str | None = None
    plan_servicio: str
    monto: Decimal
    fecha_corte: date
    estatus: str
    access_token: str
    created_at: datetime
    updated_at: datetime
    cobro_pendiente: CobroOut | None = None


class GenerarCobroRequest(BaseModel):
    monto: Decimal | None = Field(default=None, gt=0, le=1000000)
    concepto: str | None = Field(default=None, max_length=120)
    expiration: int = Field(default=1800, ge=360, le=86400)


class AccesoClienteOut(BaseModel):
    cliente_id: int
    nombre: str
    plan_servicio: str
    monto: Decimal
    fecha_corte: date
    estatus: str
    access_token: str
    pass_qr_image: str
    cobro_pendiente: CobroOut | None = None
    ultimo_folio_rastreo: str | None = None
    ultima_conciliacion: datetime | None = None


class DashboardSummaryOut(BaseModel):
    clientes_activos: int
    clientes_por_vencer: int
    clientes_vencidos: int
    monto_por_cobrar: Decimal
    total_cobrado: Decimal
    cobros_conciliados: int
    ahorro_comisiones_estimado: Decimal
    pey_configurado: bool


class LiveFeedEventOut(BaseModel):
    id: int
    tipo: str
    cliente_nombre: str
    monto: Decimal | None = None
    folio_rastreo: str | None = None
    webhook_verificado: bool
    estatus_evento: str
    created_at: datetime


class WebhookLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    webhook_id: str | None = None
    event_type: str | None = None
    cliente_id: int | None = None
    cliente_nombre: str | None = None
    cobro_id: int | None = None
    monto: Decimal | None = None
    folio_rastreo: str | None = None
    firma_valida: bool
    http_status: int
    error_detail: str | None = None
    headers_json: dict[str, Any] | None = None
    payload_json: dict[str, Any] | None = None
    created_at: datetime


class ActividadCRMOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cliente_id: int
    cliente_nombre: str
    tipo_evento: str
    descripcion: str
    created_at: datetime


class SimularWebhookDemoRequest(BaseModel):
    cliente_id: int | None = None
    codi_qr_id: str | None = None
