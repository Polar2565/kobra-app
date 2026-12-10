"""
CLI helper para probar el endpoint POST /api/webhooks/pey con firmas
criptográficas Standard Webhooks reales (válidas o inválidas).

Uso:
  python scripts/test_webhook.py --codi-qr-id <id> --amount 1.00
  python scripts/test_webhook.py --codi-qr-id <id> --invalid
"""

import argparse
from datetime import datetime, timezone
import json
import os
import secrets
import sys
from pathlib import Path

from dotenv import load_dotenv
import httpx
from standardwebhooks.webhooks import Webhook

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


def main() -> None:
    parser = argparse.ArgumentParser(description="Enviar webhook Standard Webhooks a Kobra")
    parser.add_argument("--url", default="http://127.0.0.1:8000/api/webhooks/pey")
    parser.add_argument("--codi-qr-id", required=True, help="pey_codi_qr_id del cobro pendiente")
    parser.add_argument("--amount", type=float, default=1.00)
    parser.add_argument("--invalid", action="store_true", help="Enviar firma inválida para probar rechazo 401")
    args = parser.parse_args()

    secret = os.getenv("PEY_WEBHOOK_SECRET", "").strip()
    if not secret or secret == "pendiente_configurar":
        print("ERROR: Configura PEY_WEBHOOK_SECRET (ej. whsec_...) en backend/.env antes de firmar webhooks.")
        sys.exit(1)

    now = datetime.now(timezone.utc)
    webhook_id = f"msg_{secrets.token_hex(10)}"
    tracking_key = f"KBR{now.strftime('%Y%m%d%H%M%S')}{secrets.randbelow(8999)+1000}"

    payload = {
        "type": "codi.qr.payment_received",
        "amount": args.amount,
        "codiQrId": args.codi_qr_id,
        "concept": "Pago Kobra Verificado",
        "datePaid": int(now.timestamp()),
        "numRef": str(secrets.randbelow(8999999) + 1000000),
        "transactionId": f"01KBR{secrets.token_hex(10).upper()}",
        "metadata": {
            "bankCode": 40012,
            "trackingKey": tracking_key,
            "description": "Conciliación CoDi instantánea",
        },
    }
    raw_body = json.dumps(payload, separators=(",", ":"))

    if args.invalid:
        signature = "v1,ZmFrZV9pbnZhbGlkX3NpZ25hdHVyZQ=="
    else:
        wh = Webhook(secret)
        signature = wh.sign(webhook_id, now, raw_body)

    headers = {
        "Content-Type": "application/json",
        "webhook-id": webhook_id,
        "webhook-timestamp": str(int(now.timestamp())),
        "webhook-signature": signature,
    }

    resp = httpx.post(args.url, content=raw_body, headers=headers, timeout=15.0)
    print(f"HTTP {resp.status_code}: {resp.text}")


if __name__ == "__main__":
    main()
