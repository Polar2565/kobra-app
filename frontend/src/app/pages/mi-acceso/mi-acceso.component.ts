import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { KobraLogoComponent } from '../../components/kobra-logo.component';
import { AccesoCliente, Cobro } from '../../models/kobra.models';
import { KobraApiService } from '../../services/kobra-api.service';
import { RealtimeService } from '../../services/realtime.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'kbr-mi-acceso',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, KobraLogoComponent],
  template: `
    <div
      class="min-h-screen w-full transition-colors duration-700 ease-out flex flex-col items-center justify-between px-4 py-5 sm:py-8"
      [class]="loading() || notFound() ? 'bg-[#09090B]' : isBlocked() ? 'bg-[#7F1D1D]' : 'bg-[#064E3B]'"
    >
      <!-- Top Brand Bar -->
      <header class="w-full max-w-md flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="h-8 w-8 rounded-lg bg-black/25 border border-white/15 flex items-center justify-center text-white">
            <kbr-logo variant="mono" size="sm" />
          </div>
          <span class="text-base font-bold tracking-tight text-white">Kobra</span>
        </div>

        <span class="rounded-full bg-black/25 border border-white/15 px-3 py-1 text-xs font-medium text-white/90">
          Pase de miembro
        </span>
      </header>

      <!-- Main Mobile Pass Card -->
      <main class="w-full max-w-md my-auto py-5">
        @if (loading()) {
          <div class="rounded-3xl bg-[#111114] border border-white/10 p-6 space-y-5 animate-pulse">
            <div class="mx-auto h-14 w-14 rounded-2xl bg-white/10"></div>
            <div class="mx-auto h-6 w-48 rounded bg-white/10"></div>
            <div class="mx-auto h-56 w-56 rounded-2xl bg-white/10"></div>
            <div class="h-11 w-full rounded-xl bg-white/10"></div>
          </div>
        } @else if (notFound()) {
          <div class="rounded-3xl bg-[#111114] border border-white/10 p-8 text-center">
            <p class="text-lg font-semibold text-white">Pase no encontrado</p>
            <p class="mt-2 text-sm text-zinc-400">
              Verifica que el enlace proporcionado por tu gimnasio o establecimiento sea correcto.
            </p>
          </div>
        } @else {
          @if (acceso(); as a) {
            <!-- STATE 1: ACCESO PAUSADO / PAGO PENDIENTE -->
            @if (isBlocked()) {
              <article
                class="rounded-3xl bg-[#111114] border border-red-400/30 overflow-hidden shadow-2xl transition-all duration-500"
              >
                <!-- Header -->
                <div class="bg-[#DC2626] px-6 py-5 text-center text-white">
                  <div
                    class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-black/20 border border-white/20"
                  >
                    <svg class="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                      />
                    </svg>
                  </div>

                  <h1 class="mt-3 text-xl font-extrabold tracking-tight leading-tight">
                    ACCESO BLOQUEADO
                  </h1>
                  <p class="mt-1 text-xs font-medium text-red-100">
                    Tienes un pago pendiente para reactivar tu entrada
                  </p>
                </div>

                <!-- Body -->
                <div class="p-5 sm:p-6 space-y-5">
                  <div class="flex items-center justify-between border-b border-white/[0.08] pb-4">
                    <div class="min-w-0 pr-3">
                      <p class="text-base font-semibold text-white truncate">{{ a.nombre }}</p>
                      <p class="text-xs text-zinc-400 truncate mt-0.5">{{ a.plan_servicio }}</p>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="block text-[11px] text-zinc-400">Total a pagar</span>
                      <span class="font-mono text-2xl font-bold text-white tabular-nums">
                        {{ (a.cobro_pendiente?.monto ?? a.monto) | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                      </span>
                      <span class="font-mono text-[11px] text-zinc-400 ml-1">MXN</span>
                    </div>
                  </div>

                  @if (a.cobro_pendiente; as cobro) {
                    <!-- QR Card -->
                    <div class="rounded-2xl bg-white p-4 text-center">
                      @if (cobro.qr_image_data) {
                        <img
                          [src]="cobro.qr_image_data"
                          alt="Código QR CoDi para pago"
                          class="mx-auto h-52 w-52 object-contain"
                        />
                      }
                      <p class="mt-2 text-xs font-bold text-zinc-900">
                        Código de cobro CoDi® · $0 comisión
                      </p>
                      <p class="text-[11px] text-zinc-500 mt-0.5 font-mono">
                        Referencia: {{ cobro.num_ref || cobro.pey_codi_qr_id || '—' }}
                        @if (cobro.expires_at) {
                          · Válido hasta {{ cobro.expires_at | date: 'HH:mm' }}
                        }
                      </p>
                    </div>

                    <!-- Clear Action Buttons -->
                    <div class="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        (click)="downloadQrPng(cobro)"
                        class="rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors"
                      >
                        Guardar imagen QR
                      </button>
                      <button
                        type="button"
                        (click)="copyReference(cobro)"
                        class="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] transition-colors"
                      >
                        Copiar referencia
                      </button>
                    </div>

                    <div class="text-center">
                      <button
                        type="button"
                        [disabled]="generatingQr()"
                        (click)="generarNuevoQr(a.cliente_id)"
                        class="text-[11px] text-zinc-400 hover:text-white underline underline-offset-4 disabled:opacity-50 transition-colors"
                      >
                        {{ generatingQr() ? 'Generando nuevo código...' : '¿Expiró el QR? Generar uno nuevo' }}
                      </button>
                    </div>

                    <!-- Step-by-Step Instructions -->
                    <div class="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2.5">
                      <p class="text-xs font-semibold text-zinc-200">¿Cómo pagar desde tu banco?</p>
                      <ol class="space-y-2 text-xs text-zinc-400 leading-relaxed">
                        <li class="flex gap-2.5">
                          <span class="font-mono text-zinc-200 font-semibold shrink-0">1.</span>
                          <span>Abre tu app bancaria (BBVA, Banorte, Santander, Citibanamex, HSBC, etc.) y entra a <strong class="text-zinc-200 font-medium">CoDi® → Pagar con QR</strong>.</span>
                        </li>
                        <li class="flex gap-2.5">
                          <span class="font-mono text-zinc-200 font-semibold shrink-0">2.</span>
                          <span>Escanea este código con la cámara — o si estás en el mismo celular, toca <strong class="text-zinc-200 font-medium">Guardar imagen QR</strong> y cárgalo desde tu galería en tu app bancaria.</span>
                        </li>
                        <li class="flex gap-2.5">
                          <span class="font-mono text-zinc-200 font-semibold shrink-0">3.</span>
                          <span>Autoriza el pago. En segundos esta pantalla cambiará sola a tu <strong class="text-emerald-400 font-medium">pase verde de acceso</strong>, sin enviar comprobante.</span>
                        </li>
                      </ol>
                    </div>
                  } @else {
                    <div class="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center space-y-3">
                      <p class="text-sm font-medium text-zinc-200">
                        Tu código de pago expiró o aún no se ha emitido
                      </p>
                      <p class="text-xs text-zinc-400 leading-relaxed">
                        Genera un código QR CoDi® vigente para liquidar tu mensualidad desde tu app bancaria sin comisiones.
                      </p>
                      <button
                        type="button"
                        [disabled]="generatingQr()"
                        (click)="generarNuevoQr(a.cliente_id)"
                        class="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
                      >
                        {{ generatingQr() ? 'Generando código CoDi®...' : 'Generar código QR CoDi®' }}
                      </button>
                    </div>
                  }
                </div>
              </article>
            } @else {
              <!-- STATE 2: ACCESO ACTIVO (CREDENCIAL DIGITAL) -->
              <article
                class="rounded-3xl bg-[#111114] border border-emerald-400/35 overflow-hidden shadow-2xl animate-scale-pop"
              >
                <!-- Header -->
                <div class="bg-[#10B981] px-6 py-5 text-center text-zinc-950">
                  <div
                    class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#065F46] text-white"
                  >
                    <svg class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8">
                      <path
                        class="animate-check-draw"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  </div>

                  <h1 class="mt-3 text-2xl font-extrabold tracking-tight text-white">
                    ACCESO ACTIVO
                  </h1>
                  <p class="mt-0.5 text-xs font-semibold text-emerald-950">
                    {{ justUnlocked() ? 'Pago recibido · Membresía renovada' : 'Membresía vigente' }}
                  </p>
                </div>

                <!-- Credential Body -->
                <div class="p-6 space-y-5">
                  <div class="flex items-start justify-between border-b border-white/[0.08] pb-4">
                    <div class="min-w-0 pr-3">
                      <p class="text-lg font-bold text-white truncate">{{ a.nombre }}</p>
                      <p class="text-xs text-zinc-400 truncate mt-0.5">{{ a.plan_servicio }}</p>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="block text-[11px] text-zinc-400">Vigente hasta</span>
                      <span class="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                        {{ a.fecha_corte | date: 'dd MMM yyyy' : 'UTC' }}
                      </span>
                    </div>
                  </div>

                  <!-- Entry Pass QR -->
                  <div class="rounded-2xl bg-white p-4 text-center">
                    <img
                      [src]="a.pass_qr_image"
                      alt="Código de entrada"
                      class="mx-auto h-52 w-52 object-contain"
                    />
                    <p class="mt-2 text-xs font-semibold text-zinc-900">
                      Muestra este pase en recepción para ingresar
                    </p>
                  </div>

                  <!-- Verification Details -->
                  <div class="grid grid-cols-2 gap-3 rounded-xl bg-white/[0.04] border border-white/[0.08] p-3.5">
                    <div>
                      <span class="block text-[11px] text-zinc-400">Hora actual</span>
                      <span class="font-mono text-base font-semibold text-white tabular-nums">
                        {{ liveClock() | date: 'HH:mm:ss' }}
                      </span>
                    </div>
                    <div class="text-right">
                      <span class="block text-[11px] text-zinc-400">Folio bancario</span>
                      <span class="font-mono text-xs font-medium text-emerald-300 tabular-nums break-all">
                        {{ a.ultimo_folio_rastreo || 'Al corriente' }}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            }
          }
        }
      </main>

      <!-- Subtle Footer -->
      <footer class="w-full max-w-md text-center text-[11px] text-white/60">
        Credencial digital emitida por Kobra
      </footer>
    </div>
  `,
})
export class MiAccesoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(KobraApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly token = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly notFound = signal<boolean>(false);
  readonly acceso = signal<AccesoCliente | null>(null);
  readonly justUnlocked = signal<boolean>(false);
  readonly generatingQr = signal<boolean>(false);
  readonly liveClock = signal<Date>(new Date());

  readonly isBlocked = computed(() => this.acceso()?.estatus === 'Vencido');

  ngOnInit(): void {
    const timer = setInterval(() => this.liveClock.set(new Date()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    const routeToken = this.route.snapshot.paramMap.get('token') ?? '';
    this.token.set(routeToken);

    if (!routeToken) {
      this.loading.set(false);
      this.notFound.set(true);
      return;
    }

    this.loadAccessPass(routeToken);
    this.listenRealtime(routeToken);
  }

  private loadAccessPass(token: string, showSpinner = true): void {
    if (showSpinner) this.loading.set(true);
    this.api.getAccesoCliente(token).subscribe({
      next: (data) => {
        this.acceso.set(data);
        this.loading.set(false);
        this.notFound.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notFound.set(true);
      },
    });
  }

  private listenRealtime(token: string): void {
    this.realtime
      .watchToken(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => {
        if (msg.event === 'pago_conciliado') {
          this.justUnlocked.set(true);
          this.acceso.update((prev) =>
            prev
              ? {
                  ...prev,
                  estatus: 'Activo',
                  fecha_corte: String(msg['fecha_corte'] ?? prev.fecha_corte),
                  cobro_pendiente: null,
                  ultimo_folio_rastreo: String(msg['folio_rastreo'] ?? prev.ultimo_folio_rastreo ?? ''),
                  ultima_conciliacion: String(msg['paid_at'] ?? new Date().toISOString()),
                }
              : prev
          );
          this.loadAccessPass(token, false);
          this.toast.show('Pago confirmado', 'success', 'Tu pase de acceso ya está activo.');
        } else if (msg.event === 'cliente_actualizado') {
          this.justUnlocked.set(false);
          this.loadAccessPass(token, false);
        } else if (msg.event === 'cobro_generado') {
          const newCobro = msg['cobro'] as Cobro | undefined;
          if (newCobro) {
            this.acceso.update((prev) => (prev ? { ...prev, cobro_pendiente: newCobro } : prev));
            this.toast.show('Código CoDi listo', 'info', 'Escanea o guarda el QR para pagar.');
          } else {
            this.loadAccessPass(token, false);
          }
        }
      });
  }

  generarNuevoQr(clienteId: number): void {
    this.generatingQr.set(true);
    this.api.generarCobroCodi(clienteId).subscribe({
      next: (cobro) => {
        this.generatingQr.set(false);
        this.acceso.update((prev) => (prev ? { ...prev, cobro_pendiente: cobro } : prev));
        this.toast.show('Código CoDi® generado', 'success', 'Válido por 30 minutos para pagar desde tu banco.');
      },
      error: () => {
        this.generatingQr.set(false);
        this.toast.show('No se pudo generar el código', 'danger', 'Intenta nuevamente en unos segundos.');
      },
    });
  }

  downloadQrPng(cobro: Cobro): void {
    const src = cobro.qr_image_data;
    if (!src) return;

    const img = new Image();
    img.onload = () => {
      const size = 800;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);

      const link = document.createElement('a');
      link.download = `kobra-codi-${cobro.num_ref || cobro.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      this.toast.show('QR guardado', 'success', 'Ábrelo desde tu galería en la sección CoDi® de tu banco.');
    };
    img.src = src;
  }

  async copyReference(cobro: Cobro): Promise<void> {
    const value = cobro.num_ref || cobro.pey_codi_qr_id || cobro.qr_payload || '';
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      this.toast.show('Referencia copiada', 'info', value);
    } catch {
      this.toast.show('Referencia', 'info', value);
    }
  }
}
