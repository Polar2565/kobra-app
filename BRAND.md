# Sistema de Identidad Visual — Kobra

Lineamientos oficiales de marca para la plataforma **Kobra** (CRM operativo de cobranza automatizada y control de acceso digital en tiempo real). Toda la identidad gráfica está construida en formato **vectorial SVG** para escalar sin pérdida de nitidez en aplicaciones móviles, aplicaciones de escritorio, navegadores web, favicons y material impreso.

---

## 1. Arquitectura Modular del Logotipo

El logotipo se compone de dos elementos independientes pero compatibles:
1. **Isotipo (Emblema K-Serpiente):** El trazo izquierdo en forma de `[` (en blanco `#FFFFFF`) representa una serpiente geométrica inspirada en el juego clásico retro (con cabeza angular mirando a la derecha, ojo calado, boca abierta y cuerpo segmentado hasta la cola inferior), combinada con una paloma sólida de verificación en verde esmeralda (`#10B981`) y el trazo diagonal inferior que completan la letra **K**.
2. **Logotipo Tipográfico (Wordmark):** La palabra `Kobra` en tipografía **Plus Jakarta Sans** peso ExtraBold (800), interletraje ajustado (`-0.03em`).

### Variantes Disponibles (`frontend/public/brand/`)

| Variante | Archivo | Uso Recomendado |
| :--- | :--- | :--- |
| **Isotipo (Fondo oscuro)** | [`frontend/public/brand/kobra-mark.svg`](frontend/public/brand/kobra-mark.svg) | Barras laterales, avatares internos, loaders y cabeceras compactas sobre fondo oscuro (`#0A0A0C` / `#111114`). |
| **Isotipo (Fondo claro)** | [`frontend/public/brand/kobra-mark-dark.svg`](frontend/public/brand/kobra-mark-dark.svg) | Documentos PDF, reportes impresos, tarjetas claras o fondos blancos. |
| **Isotipo Monocromático** | [`frontend/public/brand/kobra-mark-mono.svg`](frontend/public/brand/kobra-mark-mono.svg) | Sellos, marcas de agua, recibos térmicos y superficies de color sólido (usa `currentColor`, ideal para el pase bloqueado en rojo o activo en verde). |
| **Lockup Horizontal (Oscuro)** | [`frontend/public/brand/kobra-logo-horizontal.svg`](frontend/public/brand/kobra-logo-horizontal.svg) | Barra de navegación web, encabezados de escritorio y correos sobre tema oscuro. |
| **Lockup Horizontal (Claro)** | [`frontend/public/brand/kobra-logo-horizontal-light.svg`](frontend/public/brand/kobra-logo-horizontal-light.svg) | Presentaciones claras, facturación administrativa y documentación externa. |
| **Lockup Vertical (Oscuro)** | [`frontend/public/brand/kobra-logo-stacked.svg`](frontend/public/brand/kobra-logo-stacked.svg) | Pantallas de carga (splash screens), portadas de pitch deck y encabezados oscuros. |
| **Lockup Vertical (Claro)** | [`frontend/public/brand/kobra-logo-stacked-light.svg`](frontend/public/brand/kobra-logo-stacked-light.svg) | Documentación clara, modo claro en GitHub y reportes impresos. |
| **Ícono de App (Móvil / Escritorio)** | [`frontend/public/brand/kobra-app-icon.svg`](frontend/public/brand/kobra-app-icon.svg) | Ícono de aplicación PWA (`manifest.webmanifest`), iOS/Android home screen y lanzadores de escritorio (`512x512` con zona segura del 18%). |
| **Favicon** | [`frontend/public/brand/favicon.svg`](frontend/public/brand/favicon.svg) | Pestañas de navegador (`32x32` con trazos simplificados para legibilidad óptica a `16x16`). |

### Uso en Angular (`<kbr-logo>`)
El componente standalone [`kobra-logo.component.ts`](frontend/src/app/components/kobra-logo.component.ts) renderiza el SVG inline en cualquier vista:

```html
<kbr-logo variant="horizontal" size="md" />
<kbr-logo variant="mark" size="md" />
<kbr-logo variant="stacked" size="lg" />
<kbr-logo variant="mono" size="sm" />
```

---

## 2. Sistema Tipográfico

La tipografía oficial está cargada en [`frontend/src/index.html`](frontend/src/index.html) y configurada en [`frontend/tailwind.config.js`](frontend/tailwind.config.js):

- **Tipografía Principal (Marca, Títulos e Interfaz):** `Plus Jakarta Sans` (pesos `400`, `500`, `600`, `700`, `800`).
  - *Wordmark:* `ExtraBold 800`, `letter-spacing: -0.03em`.
  - *Títulos:* `Bold 700` / `ExtraBold 800`, `letter-spacing: -0.02em`.
  - *Cuerpo de texto:* `Regular 400` / `Medium 500`.
- **Tipografía Numérica y Técnica:** `JetBrains Mono` (pesos `400`, `500`, `600`) con `font-variant-numeric: tabular-nums` para importes en MXN, fechas de corte, folios de rastreo y encabezados criptográficos.

---

## 3. Paleta Cromática Oficial

| Token | Valor HEX | Rol Funcional |
| :--- | :--- | :--- |
| **Canvas Matte** | `#0A0A0C` / `#09090B` | Fondo principal de marca, app icon y consolas oscuras. |
| **Surface Card** | `#111114` | Contenedores administrativos, paneles CRM y tarjetas de auditoría. |
| **Pure Ink** | `#FFFFFF` | Wordmark, geometría principal de la cobra y contraste máximo. |
| **Emerald Active** | `#10B981` | Línea de verificación del isotipo, estado `ACCESO ACTIVO` y confirmación bancaria. |
| **Emerald Deep** | `#065F46` / `#059669` | Superficie de credencial digital habilitada y acento en fondos claros. |
| **Crimson Blocked** | `#EF4444` / `#991B1B` | Alerta de `ACCESO BLOQUEADO` y eventos de vencimiento. |
| **Amber Warning** | `#F59E0B` | Estado `Por vencer` e indicador de modo pruebas local. |

---

## 4. Tamaños Mínimos, Área de Respeto y Restricciones

- **Tamaño mínimo de uso:**
  - *Isotipo solo (`kobra-mark` / `favicon`):* `16 px` en pantalla, `8 mm` en impresión.
  - *Lockup horizontal:* `110 px` de ancho mínimo en pantalla.
- **Área de respeto (Clear Space):** Mantener un margen libre alrededor del emblema equivalente al `18%` de su altura total (ya integrado en `kobra-app-icon.svg`).
- **Restricción comercial de marca:** El nombre comercial del proyecto es exclusivamente **Kobra**. Nunca incluir las palabras `pey` ni `CoDi` dentro del logotipo, wordmark o título principal de la aplicación.
