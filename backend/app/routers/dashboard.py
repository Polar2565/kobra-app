from decimal import Decimal
from fastapi import APIRouter, Depends
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import ActividadCRM, Cliente, Cobro, WebhookLog
from app.routers.clientes import sync_expiration_status
from app.schemas import ActividadCRMOut, DashboardSummaryOut, LiveFeedEventOut

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryOut)
def get_dashboard_summary(db: Session = Depends(get_db)) -> DashboardSummaryOut:
    clientes = db.scalars(select(Cliente)).all()
    if any(sync_expiration_status(c) for c in clientes):
        db.commit()

    activos = sum(1 for c in clientes if c.estatus == "Activo")
    por_vencer = sum(1 for c in clientes if c.estatus == "Por vencer")
    vencidos = sum(1 for c in clientes if c.estatus == "Vencido")

    monto_por_cobrar = sum(
        (c.monto for c in clientes if c.estatus in ("Vencido", "Por vencer")),
        Decimal("0.00"),
    )

    total_cobrado = (
        db.scalar(select(func.coalesce(func.sum(Cobro.monto), 0)).where(Cobro.estatus == "Pagado"))
        or Decimal("0.00")
    )
    cobros_conciliados = (
        db.scalar(select(func.count(Cobro.id)).where(Cobro.estatus == "Pagado")) or 0
    )

    # Estimación de ahorro vs. pasarela de tarjeta tradicional (3.6% + IVA)
    ahorro_estimado = (Decimal(total_cobrado) * Decimal("0.04176")).quantize(Decimal("0.01"))

    return DashboardSummaryOut(
        clientes_activos=activos,
        clientes_por_vencer=por_vencer,
        clientes_vencidos=vencidos,
        monto_por_cobrar=Decimal(monto_por_cobrar).quantize(Decimal("0.01")),
        total_cobrado=Decimal(total_cobrado).quantize(Decimal("0.01")),
        cobros_conciliados=cobros_conciliados,
        ahorro_comisiones_estimado=ahorro_estimado,
        pey_configurado=settings.is_pey_configured,
    )


@router.get("/feed", response_model=list[LiveFeedEventOut])
def get_dashboard_feed(db: Session = Depends(get_db)) -> list[LiveFeedEventOut]:
    logs = db.scalars(
        select(WebhookLog).order_by(desc(WebhookLog.created_at)).limit(25)
    ).all()

    feed: list[LiveFeedEventOut] = []
    for log in logs:
        feed.append(
            LiveFeedEventOut(
                id=log.id,
                tipo=log.event_type or "webhook.event",
                cliente_nombre=log.cliente_nombre or "Remitente externo",
                monto=log.monto,
                folio_rastreo=log.folio_rastreo,
                webhook_verificado=log.firma_valida,
                estatus_evento="conciliado" if (log.firma_valida and log.http_status == 200) else "rechazado",
                created_at=log.created_at,
            )
        )
    return feed


@router.get("/actividad", response_model=list[ActividadCRMOut])
def get_dashboard_actividad(db: Session = Depends(get_db)) -> list[ActividadCRMOut]:
    items = db.scalars(
        select(ActividadCRM).order_by(desc(ActividadCRM.created_at)).limit(30)
    ).all()
    return [ActividadCRMOut.model_validate(item) for item in items]
