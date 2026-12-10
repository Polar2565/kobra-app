<p align="center">
  <img src="frontend/public/brand/kobra-app-icon.svg" alt="Kobra" width="120" />
</p>

<h1 align="center">Kobra</h1>

<p align="center">
  <strong>CRM operativo de cobranza automatizada y reactivación instantánea de accesos vía CoDi para negocios de membresías.</strong>
</p>

---

## Stack Tecnológico

- **Backend (`backend/`)**: Python 3.12 · FastAPI · SQLAlchemy 2.0 · PostgreSQL · Server-Sent Events (SSE) · validación criptográfica Standard Webhooks (`POST /api/webhooks/pey`).
- **Frontend (`frontend/`)**: Angular 19 (standalone components + Signals) · Tailwind CSS.
- **Despliegue**: Railway (`backend/Dockerfile`, `backend/Procfile`, `backend/railway.json`) y Cloudflare Pages (`frontend/public/_redirects`).

---

## Requisitos Previos

- **Python 3.12+**
- **Node.js 20+** y **npm**
- Base de datos **PostgreSQL** (local o en Railway)

---

## Arranque Rápido en Local

### 1. Clonar el repositorio
```bash
git clone git@github.com:CarlosAzaCastM/Kobra.git
cd Kobra
```

### 2. Configurar y levantar el Backend (`FastAPI`)

1. Crea `backend/.env` a partir de la plantilla `backend/.env.example`:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   Edita `backend/.env` con tus credenciales:
   ```env
   DATABASE_URL=postgresql://usuario:password@host:5432/kobra
   PEY_API_URL=https://api.pey.mx
   PEY_API_KEY=pendiente_configurar
   PEY_WEBHOOK_SECRET=pendiente_configurar
   FRONTEND_URL=http://localhost:4200
   ```
   > **Seguridad:** Nunca subas `backend/.env` al repositorio (está protegido en `.gitignore`). Mientras `PEY_API_KEY` sea `pendiente_configurar`, el backend opera en modo fallback seguro para pruebas de interfaz; al colocar tu API Key real, emitirá cobros CoDi reales contra `https://api.pey.mx`.

2. Crea el entorno virtual e instala dependencias:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. Arranca el servidor (crea tablas en PostgreSQL e inserta 5 clientes semilla automáticamente si la tabla está vacía):
   ```powershell
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```
   El backend quedará disponible en `http://localhost:8000` (healthcheck en `/api/health` y documentación en `/docs`).

### 3. Configurar y levantar el Frontend (`Angular`)

En una segunda terminal:
```powershell
cd frontend
npm install
npm start
```
Abre **`http://localhost:4200`**.

---

## Vistas del MVP

| Ruta | Descripción |
| :--- | :--- |
| `/` | Presentación del producto, vista interactiva de recepción + pase móvil con cobros CoDi® reales y evidencia del último pago verificado. |
| `/dashboard` | Resumen general con KPIs (`Clientes activos`, `Vencidos / Por cobrar`, `Total cobrado · $0 comisión CoDi`), pagos recibidos y actividad reciente. |
| `/clientes` | Buscador, filtros por estatus, enlace copiable al pase móvil, acción **Marcar vencido** y **Cobrar CoDi** con modal QR oficial. |
| `/mi-acceso/:token` | Credencial digital mobile-first con guía de pago CoDi®, botón **Guardar imagen QR (PNG)** y reactivación automática al confirmarse el pago vía webhook. |
| `/bitacora` | Auditoría técnica de cada notificación bancaria recibida (`Válida` / `Inválida`, código HTTP e inspector de encabezados y payload JSON). |

> **Pase de demo precargado ($1.00 MXN):** `http://localhost:4200/mi-acceso/kbr-sofia-demo01`

---

## Pruebas

### Pruebas unitarias y de seguridad criptográfica (Backend)
```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest tests\test_api_security.py -v
```

### Probar webhooks firmados Standard Webhooks contra local
Configura un `PEY_WEBHOOK_SECRET` válido (`whsec_...`) en `backend/.env` y ejecuta:
```powershell
cd backend
# Simular pago válido firmado (HTTP 200 -> reactiva acceso en vivo)
.\.venv\Scripts\python.exe scripts\test_webhook.py --codi-qr-id <IDC_DEL_COBRO> --amount 1.00

# Simular firma inválida (HTTP 401 -> bloqueado y registrado en /bitacora)
.\.venv\Scripts\python.exe scripts\test_webhook.py --codi-qr-id <IDC_DEL_COBRO> --invalid
```

### Compilar Frontend para producción (Cloudflare Pages)
```powershell
cd frontend
npm run build
```
Output de despliegue: `frontend/dist/kobra/browser` (incluye `_redirects` para rutas SPA).

---

## Despliegue

- **Railway (Backend):** Conecta el repositorio apuntando al directorio raíz `backend/`, agrega las variables de entorno (`DATABASE_URL`, `PEY_API_URL`, `PEY_API_KEY`, `PEY_WEBHOOK_SECRET`, `FRONTEND_URL`) y Railway construirá usando `Dockerfile`.
- **Cloudflare Pages (Frontend):** Actualiza `apiUrl` en `frontend/src/environments/environment.prod.ts` con tu URL de Railway, configura Root directory `frontend`, Build command `npm run build` y Build output directory `dist/kobra/browser`.

---

## Identidad Visual

La arquitectura modular del logotipo vectorial (isotipo, versiones horizontal/vertical para tema claro y oscuro, icono móvil/escritorio y favicon), la tipografía (`Plus Jakarta Sans` y `JetBrains Mono`) y la paleta cromática oficial están documentadas en [`BRAND.md`](BRAND.md).
