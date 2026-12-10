from datetime import date, timedelta
from decimal import Decimal
import secrets

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import Base, engine
from app.models import ActividadCRM, Cliente, Cobro
from app.services.pey_service import pey_service


def init_db_and_seed(db: Session) -> dict[str, int | bool]:
    """Ensure all PostgreSQL tables exist and seed 5 realistic clients if empty."""
    Base.metadata.create_all(bind=engine)

    existing_count = db.scalar(select(func.count(Cliente.id))) or 0
    if existing_count > 0:
        return {"seeded": False, "clientes_count": existing_count}

    today = date.today()
    seed_clientes = [
        Cliente(
            nombre="Sofía Ramírez",
            email="sofia.ramirez@kobra-demo.mx",
            telefono="5512345678",
            plan_servicio="Membresía Acceso Total",
            monto=Decimal("1.00"),
            fecha_corte=today - timedelta(days=1),
            estatus="Vencido",
            access_token="kbr-sofia-demo01",
        ),
        Cliente(
            nombre="Mateo Castellanos",
            email="mateo.c@ironhouse.mx",
            telefono="5523456789",
            plan_servicio="Gimnasio Black · Mensual",
            monto=Decimal("899.00"),
            fecha_corte=today + timedelta(days=18),
            estatus="Activo",
            access_token=f"kbr-{secrets.token_urlsafe(9).lower()}",
        ),
        Cliente(
            nombre="Valeria Domínguez",
            email="valeria@nomadacowork.mx",
            telefono="5534567890",
            plan_servicio="Coworking Hot Desk · Pro",
            monto=Decimal("2450.00"),
            fecha_corte=today + timedelta(days=2),
            estatus="Por vencer",
            access_token=f"kbr-{secrets.token_urlsafe(9).lower()}",
        ),
        Cliente(
            nombre="Diego Herrera",
            email="diego.herrera@jiujitsumx.com",
            telefono="5545678901",
            plan_servicio="Academia Jiu-Jitsu · Ilimitado",
            monto=Decimal("1350.00"),
            fecha_corte=today - timedelta(days=4),
            estatus="Vencido",
            access_token=f"kbr-{secrets.token_urlsafe(9).lower()}",
        ),
        Cliente(
            nombre="Camila Mendoza",
            email="camila@studioroma.mx",
            telefono="5556789012",
            plan_servicio="Pilates Reformer · 12 Clases",
            monto=Decimal("1690.00"),
            fecha_corte=today + timedelta(days=24),
            estatus="Activo",
            access_token=f"kbr-{secrets.token_urlsafe(9).lower()}",
        ),
    ]

    db.add_all(seed_clientes)
    db.flush()

    # Pre-generate an initial CoDi QR for the $1.00 MXN demo client so /mi-acceso/kbr-sofia-demo01 works immediately
    demo_client = seed_clientes[0]
    try:
        qr_res = pey_service.create_codi_qr(
            monto=demo_client.monto,
            concepto=f"Kobra {demo_client.plan_servicio}",
            cliente_id=demo_client.id,
            access_token=demo_client.access_token,
        )
        demo_cobro = Cobro(
            cliente_id=demo_client.id,
            monto=demo_client.monto,
            concepto=f"Kobra {demo_client.plan_servicio}"[:200],
            estatus="Pendiente",
            pey_codi_qr_id=qr_res.codi_qr_id,
            num_ref=qr_res.num_ref,
            qr_payload=qr_res.qr_payload,
            qr_image_data=qr_res.qr_image_data,
            modo_simulacion=qr_res.modo_simulacion,
            expires_at=qr_res.expires_at,
        )
        db.add(demo_cobro)
        db.add(
            ActividadCRM(
                cliente_id=demo_client.id,
                cliente_nombre=demo_client.nombre,
                tipo_evento="COBRO_GENERADO",
                descripcion=f"Orden CoDi inicial de prueba por ${demo_client.monto:.2f} MXN lista para escaneo.",
            )
        )
    except Exception:
        # Never block startup seed if external API call fails on initial boot
        pass

    db.commit()
    return {"seeded": True, "clientes_count": len(seed_clientes)}
