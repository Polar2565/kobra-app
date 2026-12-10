---
name: kobra-guardrails
description: Reglas técnicas, de seguridad y de negocio obligatorias para el proyecto Kobra (hackathon pey.build). Úsala siempre al modificar backend, endpoints de pago, webhooks o interfaz.
---

# Reglas Inquebrantables de Kobra

1. **Sin Sandbox:** `api.pey.mx` opera directo en producción. Nunca inventes URLs como `sandbox.pey.mx` o `dev.pey.mx`.
2. **Seguridad de Credenciales:** Jamás expongas `PEY_API_KEY`, `PEY_WEBHOOK_SECRET` ni `DATABASE_URL` en el código fuente de Angular ni en archivos rastreados por Git.
3. **Validación de Webhooks:** Ningún pase de cliente (`/mi-acceso/:token`) puede cambiar a estado `Activo` por una petición directa del frontend tras pagar; únicamente el webhook autenticado en `POST /api/webhooks/pey` puede conciliar el pago y disparar el evento en tiempo real.
4. **Regla de Naming:** El producto se llama **Kobra**. Nunca incluyas las palabras "pey" ni "CoDi" dentro del nombre de la aplicación o título principal del sitio.
5. **Alcance Cerrado:** Mantén estrictamente las 4 vistas del MVP (`/dashboard`, `/clientes`, `/mi-acceso/:token`, `/bitacora`). No agregues módulos extra (facturación CFDI, roles complejos, inventarios) que comprometan la estabilidad del demo en vivo.