import base64
import io
import json
import re
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any

import httpx
import qrcode
from qrcode.image.svg import SvgPathImage
from standardwebhooks.webhooks import Webhook

from app.config import settings


@dataclass
class CodiQrResult:
    codi_qr_id: str
    num_ref: str
    qr_payload: str
    qr_image_data: str
    expires_at: datetime
    modo_simulacion: bool
    raw_response: dict[str, Any]


def sanitize_banxico_concept(concept: str) -> str:
    """Banxico CoDi concepts allow concise plain characters (max 40 chars)."""
    replacements = {
        "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ñ": "n",
        "Á": "A", "É": "E", "Í": "I", "Ó": "O", "Ú": "U", "Ñ": "N",
    }
    cleaned = "".join(replacements.get(ch, ch) for ch in concept)
    cleaned = re.sub(r"[^A-Za-z0-9 \-./#]", "", cleaned).strip()
    return (cleaned or "Pago Kobra")[:40]


def generate_num_ref() -> str:
    """Generate a 7-digit Banxico numeric reference."""
    return f"{secrets.randbelow(8999999) + 1000000}"


def generate_qr_data_uri(content: str) -> str:
    """Generate a razor-sharp SVG QR code with white quiet zone as a data URI."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=3,
    )
    qr.add_data(content)
    qr.make(fit=True)

    img = qr.make_image(image_factory=SvgPathImage)
    buffer = io.BytesIO()
    img.save(buffer)
    svg_text = buffer.getvalue().decode("utf-8")

    # Inject explicit white background rect for reliable camera scanning on dark UIs
    svg_text = re.sub(
        r"(<svg\b[^>]*>)",
        r'\1<rect width="100%" height="100%" fill="#ffffff"/>',
        svg_text,
        count=1,
    )
    b64 = base64.b64encode(svg_text.encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{b64}"


def _extract_qr_representation(payload: dict[str, Any]) -> tuple[str, str]:
    """
    Extract raw QR payload & renderable image data URI from pey.mx API response.
    Handles direct image data URIs, raw base64 PNGs, or Banxico CoDi strings.
    """
    container = payload.get("data") if isinstance(payload.get("data"), dict) else payload

    image_candidate = (
        container.get("qrImage")
        or container.get("qr_image")
        or container.get("image")
        or container.get("qrBase64")
    )
    string_candidate = (
        container.get("qr")
        or container.get("qrCode")
        or container.get("qr_code")
        or container.get("qrData")
        or container.get("qrString")
        or container.get("cadenaInformacion")
        or container.get("payload")
    )

    if isinstance(string_candidate, dict):
        string_candidate = json.dumps(string_candidate, separators=(",", ":"))

    if isinstance(image_candidate, str) and image_candidate.strip():
        img_str = image_candidate.strip()
        if img_str.startswith("data:image/"):
            return str(string_candidate or img_str), img_str
        if img_str.startswith("iVBOR") or img_str.startswith("/9j/"):
            mime = "image/png" if img_str.startswith("iVBOR") else "image/jpeg"
            return str(string_candidate or img_str), f"data:{mime};base64,{img_str}"

    if isinstance(string_candidate, str) and string_candidate.strip():
        raw_str = string_candidate.strip()
        if raw_str.startswith("data:image/"):
            return raw_str, raw_str
        if raw_str.startswith("iVBOR"):
            return raw_str, f"data:image/png;base64,{raw_str}"
        return raw_str, generate_qr_data_uri(raw_str)

    fallback_str = json.dumps(container, separators=(",", ":"))
    return fallback_str, generate_qr_data_uri(fallback_str)


class PeyService:
    """Production client for https://api.pey.mx (CoDi QR, Push & Standard Webhooks)."""

    def __init__(self) -> None:
        self.base_url = settings.PEY_API_URL.rstrip("/")

    def create_codi_qr(
        self,
        *,
        monto: Decimal,
        concepto: str,
        cliente_id: int,
        access_token: str,
        expiration: int = 1800,
    ) -> CodiQrResult:
        num_ref = generate_num_ref()
        clean_concept = sanitize_banxico_concept(concepto)
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=expiration)

        if not settings.is_pey_configured:
            # Controlled backend-only fallback while PEY_API_KEY == pendiente_configurar
            codi_qr_id = secrets.token_hex(5)
            demo_codi_payload = json.dumps(
                {
                    "TYP": 20,
                    "v": {"DEV": "KOBRA-DEMO"},
                    "ic": {
                        "IDC": codi_qr_id,
                        "SER": int(num_ref),
                        "AMT": float(monto),
                        "CON": clean_concept,
                    },
                },
                separators=(",", ":"),
            )
            qr_image = generate_qr_data_uri(demo_codi_payload)
            return CodiQrResult(
                codi_qr_id=codi_qr_id,
                num_ref=num_ref,
                qr_payload=demo_codi_payload,
                qr_image_data=qr_image,
                expires_at=expires_at,
                modo_simulacion=True,
                raw_response={
                    "mode": "backend_fallback",
                    "codiQrId": codi_qr_id,
                    "numRef": num_ref,
                    "amount": float(monto),
                    "concept": clean_concept,
                },
            )

        url = f"{self.base_url}/codi/qr"
        request_body = {
            "amount": float(monto),
            "concept": clean_concept,
            "expiration": expiration,
            "numRef": num_ref,
            "externalMetadata": {
                "clientId": str(cliente_id),
                "accessToken": access_token,
            },
        }
        headers = {
            "Authorization": f"Bearer {settings.PEY_API_KEY.strip()}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

        with httpx.Client(timeout=20.0) as client:
            response = client.post(url, json=request_body, headers=headers)
            response.raise_for_status()
            data = response.json()

        container = data.get("data") if isinstance(data.get("data"), dict) else data
        codi_qr_id = str(
            container.get("codiQrId")
            or container.get("id")
            or container.get("idc")
            or secrets.token_hex(5)
        )
        returned_ref = str(container.get("numRef") or num_ref)
        qr_payload, qr_image_data = _extract_qr_representation(data)

        return CodiQrResult(
            codi_qr_id=codi_qr_id,
            num_ref=returned_ref,
            qr_payload=qr_payload,
            qr_image_data=qr_image_data,
            expires_at=expires_at,
            modo_simulacion=False,
            raw_response=data,
        )

    def create_codi_push(
        self,
        *,
        monto: Decimal,
        phone_number: str,
        concepto: str,
        cliente_id: int,
        expiration: int = 360,
    ) -> dict[str, Any]:
        """Production CoDi Push Notification endpoint (POST https://api.pey.mx/codi/pn)."""
        if not settings.is_pey_configured:
            return {
                "mode": "backend_fallback",
                "status": "simulated_push",
                "phoneNumber": phone_number,
                "amount": float(monto),
            }

        url = f"{self.base_url}/codi/pn"
        request_body = {
            "amount": float(monto),
            "phoneNumber": re.sub(r"\D", "", phone_number)[-10:],
            "concept": sanitize_banxico_concept(concepto),
            "expiration": expiration,
            "externalMetadata": {"clientId": str(cliente_id)},
        }
        headers = {
            "Authorization": f"Bearer {settings.PEY_API_KEY.strip()}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        with httpx.Client(timeout=20.0) as client:
            response = client.post(url, json=request_body, headers=headers)
            response.raise_for_status()
            return response.json()

    def verify_webhook_signature(
        self, raw_body: bytes, headers: dict[str, str]
    ) -> tuple[bool, str | None]:
        """
        Cryptographically verify incoming pey webhooks using Standard Webhooks
        headers: webhook-id, webhook-timestamp, webhook-signature.
        """
        if not settings.is_webhook_secret_configured:
            return False, "PEY_WEBHOOK_SECRET no configurado en el servidor"

        normalized = {k.lower(): v for k, v in headers.items()}
        required_headers = ("webhook-id", "webhook-timestamp", "webhook-signature")
        missing = [h for h in required_headers if not normalized.get(h)]
        if missing:
            return False, f"Encabezados de firma faltantes: {', '.join(missing)}"

        try:
            wh = Webhook(settings.PEY_WEBHOOK_SECRET.strip())
            wh.verify(
                raw_body.decode("utf-8"),
                {
                    "webhook-id": normalized["webhook-id"],
                    "webhook-timestamp": normalized["webhook-timestamp"],
                    "webhook-signature": normalized["webhook-signature"],
                },
            )
            return True, None
        except Exception as exc:
            return False, f"Firma criptográfica inválida: {exc}"


pey_service = PeyService()
