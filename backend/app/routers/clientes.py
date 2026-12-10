from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ActividadCRM, Cliente, Cobro
from app.schemas import AccesoClienteOut, ClienteOut, CobroOut, GenerarCobroRequest
from app.services.pey_service import generate_qr_data_uri, pey_service
from app.services.sse_manager import sse_broker

router = APIRouter(prefix="/api", tags=["Clientes y Acceso"])


def expire_stale_charges(cliente: Cliente) -> bool:
    """Mark pending CoDi QRs as Expirado once expires_at has passed."""
    now = datetime.now(timezone.utc)
    changed = False
    for cobro in cliente.cobros:
        if cobro.estatus == "Pendiente" and cobro.expires_at is not None:
            exp = cobro.expires_at
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp <= now:
                cobro.estatus = "Expirado"
                changed = True
    return changed


def sync_expiration_status(cliente: Cliente) -> bool:
    """Enforce Cobro-Acceso coupling: if fecha_corte < today, force Vencido."""
    today = date.today()
    changed = False
    if cliente.fecha_corte < today and cliente.estatus != "Vencido":
        cliente.estatus = "Vencido"
        changed = True
    elif 0 <= (cliente.fecha_corte - today).days <= 3 and cliente.estatus == "Activo":
        cliente.estatus = "Por vencer"
        changed = True
    return changed


def _serialize_cliente(cliente: Cliente) -> ClienteOut:
    pendiente = next((c for c in cliente.cobros if c.estatus == "Pendiente"), None)
    return ClienteOut(
        id=cliente.id,
        nombre=cliente.nombre,
        email=cliente.email,
        telefono=cliente.telefono,
        plan_servicio=cliente.plan_servicio,
        monto=cliente.monto,
        fecha_corte=cliente.fecha_corte,
        estatus=cliente.estatus,
        access_token=cliente.access_token,
        created_at=cliente.created_at,
        updated_at=cliente.updated_at,
        cobro_pendiente=CobroOut.model_validate(pendiente) if pendiente else None,
    )


@router.get("/clientes", response_model=list[ClienteOut])
def list_clientes(
    estatus: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ClienteOut]:
    stmt = select(Cliente).options(selectinload(Cliente.cobros)).order_by(Cliente.id.asc())
    if estatus and estatus != "Todos":
        stmt = stmt.where(Cliente.estatus == estatus)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            Cliente.nombre.ilike(pattern) | Cliente.plan_servicio.ilike(pattern)
        )

    clientes = db.scalars(stmt).all()
    dirty = False
    for c in clientes:
        if sync_expiration_status(c):
            dirty = True
        if expire_stale_charges(c):
            dirty = True
    if dirty:
        db.commit()
    return [_serialize_cliente(c) for c in clientes]


@router.post("/clientes/{cliente_id}/simular-vencimiento", response_model=ClienteOut)
def simular_vencimiento(cliente_id: int, db: Session = Depends(get_db)) -> ClienteOut:
    cliente = db.scalar(
        select(Cliente)
        .options(selectinload(Cliente.cobros))
        .where(Cliente.id == cliente_id)
    )
    if not cliente:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cliente no encontrado")

    cliente.estatus = "Vencido"
    cliente.fecha_corte = date.today() - timedelta(days=1)
    db.add(
        ActividadCRM(
            cliente_id=cliente.id,
            cliente_nombre=cliente.nombre,
            tipo_evento="CORTE_SIMULADO",
            descripcion=f"Corte vencido ({cliente.fecha_corte.isoformat()}). Pase digital pausado automáticamente.",
        )
    )
    db.commit()
    db.refresh(cliente)

    sse_broker.publish(
        "cliente_actualizado",
        {
            "cliente_id": cliente.id,
            "cliente_nombre": cliente.nombre,
            "estatus": cliente.estatus,
            "fecha_corte": cliente.fecha_corte.isoformat(),
            "monto": str(cliente.monto),
            "access_token": cliente.access_token,
        },
        token=cliente.access_token,
    )

    return _serialize_cliente(cliente)


@router.post("/clientes/{cliente_id}/generar-cobro", response_model=CobroOut, status_code=status.HTTP_201_CREATED)
def generar_cobro_codi(
    cliente_id: int,
    payload: GenerarCobroRequest | None = None,
    db: Session = Depends(get_db),
) -> CobroOut:
    cliente = db.scalar(
        select(Cliente)
        .options(selectinload(Cliente.cobros))
        .where(Cliente.id == cliente_id)
    )
    if not cliente:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cliente no encontrado")

    monto_cobro: Decimal = (payload.monto if payload and payload.monto else cliente.monto)
    concepto = (
        payload.concepto
        if payload and payload.concepto
        else f"Kobra {cliente.plan_servicio}"
    )
    expiration = payload.expiration if payload else 1800

    # Mark previous pending charges for this client as expired so only 1 active QR exists
    for existing in cliente.cobros:
        if existing.estatus == "Pendiente":
            existing.estatus = "Expirado"

    try:
        qr_res = pey_service.create_codi_qr(
            monto=monto_cobro,
            concepto=concepto,
            cliente_id=cliente.id,
            access_token=cliente.access_token,
            expiration=expiration,
        )
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Error al generar cobro CoDi en pey.mx: {exc}",
        ) from exc

    cobro = Cobro(
        cliente_id=cliente.id,
        monto=monto_cobro,
        concepto=concepto[:200],
        estatus="Pendiente",
        pey_codi_qr_id=qr_res.codi_qr_id,
        num_ref=qr_res.num_ref,
        qr_payload=qr_res.qr_payload,
        qr_image_data=qr_res.qr_image_data,
        modo_simulacion=qr_res.modo_simulacion,
        expires_at=qr_res.expires_at,
    )
    db.add(cobro)
    db.add(
        ActividadCRM(
            cliente_id=cliente.id,
            cliente_nombre=cliente.nombre,
            tipo_evento="COBRO_GENERADO",
            descripcion=f"Orden CoDi emitida por ${monto_cobro:.2f} MXN (Ref: {qr_res.num_ref}).",
        )
    )
    db.commit()
    db.refresh(cobro)

    cobro_out = CobroOut.model_validate(cobro)

    # Notify mobile pass & admin screens immediately that a fresh CoDi QR is ready
    sse_broker.publish(
        "cobro_generado",
        {
            "cliente_id": cliente.id,
            "cliente_nombre": cliente.nombre,
            "access_token": cliente.access_token,
            "cobro": cobro_out.model_dump(mode="json"),
        },
        token=cliente.access_token,
    )

    return cobro_out


@router.get("/acceso/{token}", response_model=AccesoClienteOut)
def get_acceso_cliente(token: str, db: Session = Depends(get_db)) -> AccesoClienteOut:
    cliente = db.scalar(
        select(Cliente)
        .options(selectinload(Cliente.cobros))
        .where(Cliente.access_token == token)
    )
    if not cliente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pase digital no encontrado",
        )

    dirty = sync_expiration_status(cliente)
    if expire_stale_charges(cliente):
        dirty = True
    if dirty:
        db.commit()
        db.refresh(cliente)

    cobro_pendiente = next((c for c in cliente.cobros if c.estatus == "Pendiente"), None)
    ultimo_pagado = db.scalar(
        select(Cobro)
        .where(Cobro.cliente_id == cliente.id, Cobro.estatus == "Pagado")
        .order_by(desc(Cobro.paid_at))
        .limit(1)
    )

    pass_payload = f"KOBRA-PASS|{cliente.access_token}|{cliente.id}|{cliente.fecha_corte.isoformat()}"
    pass_qr_image = generate_qr_data_uri(pass_payload)

    return AccesoClienteOut(
        cliente_id=cliente.id,
        nombre=cliente.nombre,
        plan_servicio=cliente.plan_servicio,
        monto=cliente.monto,
        fecha_corte=cliente.fecha_corte,
        estatus=cliente.estatus,
        access_token=cliente.access_token,
        pass_qr_image=pass_qr_image,
        cobro_pendiente=CobroOut.model_validate(cobro_pendiente) if cobro_pendiente else None,
        ultimo_folio_rastreo=ultimo_pagado.folio_rastreo if ultimo_pagado else None,
        ultima_conciliacion=ultimo_pagado.paid_at if ultimo_pagado else None,
    )
