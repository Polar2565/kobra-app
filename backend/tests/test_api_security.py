from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import json
import secrets
import sys
from pathlib import Path
import unittest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from standardwebhooks.webhooks import Webhook

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.config import settings  # noqa: E402
from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Cliente, Cobro, WebhookLog  # noqa: E402


class KobraApiSecurityTest(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=self.engine)
        self.TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)

        def override_get_db():
            db = self.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

        # Seed one test client
        db = self.TestingSessionLocal()
        self.cliente = Cliente(
            nombre="Cliente Prueba",
            email="prueba@kobra.mx",
            plan_servicio="Plan Demo $1",
            monto=Decimal("1.00"),
            fecha_corte=date.today() - timedelta(days=1),
            estatus="Vencido",
            access_token="kbr-test-token-01",
        )
        db.add(self.cliente)
        db.commit()
        db.refresh(self.cliente)
        self.cliente_id = self.cliente.id
        db.close()

        self._orig_secret = settings.PEY_WEBHOOK_SECRET
        self._orig_key = settings.PEY_API_KEY
        settings.PEY_API_KEY = "pendiente_configurar"
        settings.PEY_WEBHOOK_SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw"

    def tearDown(self) -> None:
        settings.PEY_WEBHOOK_SECRET = self._orig_secret
        settings.PEY_API_KEY = self._orig_key
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=self.engine)

    def test_full_codi_webhook_lifecycle_and_cryptographic_security(self) -> None:
        # 1. Generate CoDi QR charge
        gen_resp = self.client.post(f"/api/clientes/{self.cliente_id}/generar-cobro")
        self.assertEqual(gen_resp.status_code, 201)
        cobro = gen_resp.json()
        self.assertTrue(cobro["qr_image_data"].startswith("data:image/svg+xml;base64,"))
        codi_qr_id = cobro["pey_codi_qr_id"]

        # 2. Check mobile pass is currently blocked (Vencido)
        pass_resp = self.client.get("/api/acceso/kbr-test-token-01")
        self.assertEqual(pass_resp.status_code, 200)
        self.assertEqual(pass_resp.json()["estatus"], "Vencido")

        # 3. Attempt unsigned / forged webhook -> MUST be rejected with 401 and logged!
        now = datetime.now(timezone.utc)
        forged_payload = {
            "type": "codi.qr.payment_received",
            "amount": 1.00,
            "codiQrId": codi_qr_id,
            "transactionId": "01FORGEDTXN",
            "metadata": {"trackingKey": "FORGED999"},
        }
        raw_forged = json.dumps(forged_payload, separators=(",", ":"))
        forged_resp = self.client.post(
            "/api/webhooks/pey",
            content=raw_forged,
            headers={
                "Content-Type": "application/json",
                "webhook-id": "msg_forged_01",
                "webhook-timestamp": str(int(now.timestamp())),
                "webhook-signature": "v1,aW52YWxpZF9zaWduYXR1cmU=",
            },
        )
        self.assertEqual(forged_resp.status_code, 401)

        # Verify client is STILL Vencido
        self.assertEqual(self.client.get("/api/acceso/kbr-test-token-01").json()["estatus"], "Vencido")

        # 4. Send validly signed Standard Webhooks payment event -> MUST return 200 and activate!
        wh = Webhook(settings.PEY_WEBHOOK_SECRET)
        valid_id = f"msg_{secrets.token_hex(6)}"
        valid_payload = {
            "type": "codi.qr.payment_received",
            "amount": 1.00,
            "codiQrId": codi_qr_id,
            "datePaid": int(now.timestamp()),
            "numRef": cobro["num_ref"],
            "transactionId": "01VALIDTXN999",
            "metadata": {"trackingKey": "BANXICO2026FOLIO1"},
        }
        raw_valid = json.dumps(valid_payload, separators=(",", ":"))
        valid_sig = wh.sign(valid_id, now, raw_valid)

        valid_resp = self.client.post(
            "/api/webhooks/pey",
            content=raw_valid,
            headers={
                "Content-Type": "application/json",
                "webhook-id": valid_id,
                "webhook-timestamp": str(int(now.timestamp())),
                "webhook-signature": valid_sig,
            },
        )
        self.assertEqual(valid_resp.status_code, 200)
        self.assertTrue(valid_resp.json()["conciliado"])

        # 5. Verify pass is NOW Activo with updated folio
        active_pass = self.client.get("/api/acceso/kbr-test-token-01").json()
        self.assertEqual(active_pass["estatus"], "Activo")
        self.assertEqual(active_pass["ultimo_folio_rastreo"], "BANXICO2026FOLIO1")

        # 6. Verify bitácora recorded BOTH the rejected (401) and valid (200) webhook!
        logs = self.client.get("/api/bitacora").json()
        self.assertEqual(len(logs), 2)
        self.assertTrue(any(l["firma_valida"] is False and l["http_status"] == 401 for l in logs))
        self.assertTrue(any(l["firma_valida"] is True and l["http_status"] == 200 for l in logs))

        # 7. Verify KPI summary shows $1.00 collected and 1 active client
        summary = self.client.get("/api/dashboard/summary").json()
        self.assertEqual(summary["clientes_activos"], 1)
        self.assertEqual(Decimal(str(summary["total_cobrado"])), Decimal("1.00"))

        # 8. Verify idempotency: resending the same signed webhook MUST NOT add another 30 days
        first_corte = active_pass["fecha_corte"]
        dup_resp = self.client.post(
            "/api/webhooks/pey",
            content=raw_valid,
            headers={
                "Content-Type": "application/json",
                "webhook-id": f"msg_{secrets.token_hex(6)}",
                "webhook-timestamp": str(int(now.timestamp())),
                "webhook-signature": valid_sig,
            },
        )
        # Re-sign with new id to test idempotency properly
        dup_id = f"msg_{secrets.token_hex(6)}"
        dup_sig = wh.sign(dup_id, now, raw_valid)
        dup_resp = self.client.post(
            "/api/webhooks/pey",
            content=raw_valid,
            headers={
                "Content-Type": "application/json",
                "webhook-id": dup_id,
                "webhook-timestamp": str(int(now.timestamp())),
                "webhook-signature": dup_sig,
            },
        )
        self.assertEqual(dup_resp.status_code, 200)
        self.assertEqual(dup_resp.json()["status"], "already_processed")
        after_dup_pass = self.client.get("/api/acceso/kbr-test-token-01").json()
        self.assertEqual(after_dup_pass["fecha_corte"], first_corte)

        # 9. Verify actividad_crm recorded COBRO_GENERADO, PAGO_CONFIRMADO, ACCESO_REACTIVADO
        actividades = self.client.get("/api/dashboard/actividad").json()
        tipos = [a["tipo_evento"] for a in actividades]
        self.assertIn("COBRO_GENERADO", tipos)
        self.assertIn("PAGO_CONFIRMADO", tipos)
        self.assertIn("ACCESO_REACTIVADO", tipos)

        # 10. Simulate expiration -> returns to Vencido
        exp_resp = self.client.post(f"/api/clientes/{self.cliente_id}/simular-vencimiento")
        self.assertEqual(exp_resp.status_code, 200)
        self.assertEqual(exp_resp.json()["estatus"], "Vencido")

        # 11. Demo simulator works when PEY_API_KEY is not configured and activates pass
        sim_resp = self.client.post(
            "/api/webhooks/simular-demo",
            json={"cliente_id": self.cliente_id},
        )
        self.assertEqual(sim_resp.status_code, 200)
        self.assertTrue(sim_resp.json()["firma_valida"])
        self.assertEqual(self.client.get("/api/acceso/kbr-test-token-01").json()["estatus"], "Activo")

    def test_sse_broker_subscribe_and_publish(self) -> None:
        from app.services.sse_manager import SSEEventBroker

        broker = SSEEventBroker()
        global_sub = broker.subscribe()
        token_sub = broker.subscribe(token_filter="kbr-test-token-01")
        self.assertEqual(broker.active_connections, 2)

        broker.publish("pago_conciliado", {"cliente_id": 1}, token="kbr-test-token-01")
        self.assertFalse(global_sub.queue.empty())
        self.assertFalse(token_sub.queue.empty())

        broker.unsubscribe(global_sub)
        broker.unsubscribe(token_sub)
        self.assertEqual(broker.active_connections, 0)


if __name__ == "__main__":
    unittest.main()
