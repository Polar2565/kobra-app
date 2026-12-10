from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, JSON, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Cliente(Base):
    __tablename__ = "clientes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(140), nullable=False)
    email: Mapped[str | None] = mapped_column(String(160), nullable=True)
    telefono: Mapped[str | None] = mapped_column(String(30), nullable=True)
    plan_servicio: Mapped[str] = mapped_column(String(140), nullable=False)
    monto: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    fecha_corte: Mapped[date] = mapped_column(Date, nullable=False)
    estatus: Mapped[str] = mapped_column(String(32), nullable=False, default="Activo", index=True)
    access_token: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    cobros: Mapped[list["Cobro"]] = relationship(
        "Cobro", back_populates="cliente", cascade="all, delete-orphan", order_by="Cobro.created_at.desc()"
    )


class Cobro(Base):
    __tablename__ = "cobros"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id", ondelete="CASCADE"), nullable=False, index=True)
    monto: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    concepto: Mapped[str] = mapped_column(String(200), nullable=False)
    estatus: Mapped[str] = mapped_column(String(32), nullable=False, default="Pendiente", index=True)
    pey_codi_qr_id: Mapped[str | None] = mapped_column(String(120), index=True, nullable=True)
    pey_transaction_id: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True)
    num_ref: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    folio_rastreo: Mapped[str | None] = mapped_column(String(120), nullable=True)
    qr_payload: Mapped[str | None] = mapped_column(Text, nullable=True)
    qr_image_data: Mapped[str | None] = mapped_column(Text, nullable=True)
    modo_simulacion: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    cliente: Mapped["Cliente"] = relationship("Cliente", back_populates="cobros")


class WebhookLog(Base):
    __tablename__ = "webhook_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    webhook_id: Mapped[str | None] = mapped_column(String(120), index=True, nullable=True)
    event_type: Mapped[str | None] = mapped_column(String(80), nullable=True)
    cliente_id: Mapped[int | None] = mapped_column(ForeignKey("clientes.id", ondelete="SET NULL"), nullable=True)
    cliente_nombre: Mapped[str | None] = mapped_column(String(140), nullable=True)
    cobro_id: Mapped[int | None] = mapped_column(ForeignKey("cobros.id", ondelete="SET NULL"), nullable=True)
    monto: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    folio_rastreo: Mapped[str | None] = mapped_column(String(120), nullable=True)
    firma_valida: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    http_status: Mapped[int] = mapped_column(Integer, nullable=False)
    error_detail: Mapped[str | None] = mapped_column(String(255), nullable=True)
    headers_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    payload_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)


class ActividadCRM(Base):
    __tablename__ = "actividad_crm"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id", ondelete="CASCADE"), nullable=False, index=True)
    cliente_nombre: Mapped[str] = mapped_column(String(140), nullable=False)
    tipo_evento: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
