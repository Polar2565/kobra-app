import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { KobraLogoComponent } from '../../components/kobra-logo.component';
import { AccesoCliente, Cobro, DashboardSummary, LiveFeedEvent } from '../../models/kobra.models';
import { KobraApiService } from '../../services/kobra-api.service';
import { RealtimeService } from '../../services/realtime.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'kbr-landing',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, KobraLogoComponent],
  template: `
    <div class="min-h-screen bg-[#0A0A0C] text-zinc-100">
      <!-- Navigation -->
      <header class="border-b border-white/[0.08] bg-[#0A0A0C]/90 backdrop-blur sticky top-0 z-30">
        <div class="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a routerLink="/" class="flex items-center">
            <kbr-logo variant="horizontal" size="md" />
          </a>

          <nav class="flex items-center gap-1 sm:gap-2 text-sm">
            <a
              routerLink="/dashboard"
              class="px-3 py-1.5 rounded-md text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors"
            >
              Resumen
            </a>
            <a
              routerLink="/clientes"
              class="px-3 py-1.5 rounded-md text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors"
            >
              Clientes
            </a>
            <a
              routerLink="/bitacora"
              class="hidden sm:inline-flex px-3 py-1.5 rounded-md text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors"
            >
              Bitácora
            </a>
            <a
              [routerLink]="['/mi-acceso', demoToken]"
              class="ml-1 px-3.5 py-1.5 rounded-md bg-white text-zinc-950 font-semibold text-xs sm:text-sm hover:bg-zinc-200 transition-colors"
            >
              Ver pase móvil
            </a>
          </nav>
        </div>
      </header>

      <!-- Hero -->
      <section class="mx-auto max-w-6xl px-5 sm:px-8 pt-14 pb-12 border-b border-white/[0.08]">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div class="lg:col-span-8 space-y-5">
            <h1 class="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight text-white leading-[1.06]">
              Cobra mensualidades con CoDi® y habilita accesos al instante.
            </h1>
            <p class="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
              Kobra conecta las fechas de corte de tu gimnasio, academia o coworking directamente con la credencial digital de cada miembro. Sin capturas por WhatsApp ni comisiones por tarjeta.
            </p>
            <div class="flex flex-wrap items-center gap-3 pt-1">
              <a
                routerLink="/dashboard"
                class="px-5 py-2.5 rounded-lg bg-emerald-500 text-zinc-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
              >
                Abrir panel de control
              </a>
              <a
                href="#flujo"
                class="px-5 py-2.5 rounded-lg border border-white/15 text-zinc-200 font-medium text-sm hover:bg-white/[0.06] transition-colors"
              >
                Probar cobro real de $1.00
              </a>
            </div>
          </div>

          <div class="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-6 lg:pt-0 lg:pl-8 space-y-4">
            <div class="flex items-baseline justify-between border-b border-white/[0.06] pb-3">
              <span class="text-xs text-zinc-500">Comisión bancaria</span>
              <span class="font-mono text-lg font-semibold text-emerald-400 tabular-nums">$0.00 MXN</span>
            </div>
            <div class="flex items-baseline justify-between border-b border-white/[0.06] pb-3">
              <span class="text-xs text-zinc-500">Liquidación</span>
              <span class="text-sm font-medium text-zinc-200">Directo a tu cuenta (CoDi®)</span>
            </div>
            <div class="flex items-baseline justify-between">
              <span class="text-xs text-zinc-500">Activación de acceso</span>
              <span class="text-sm font-medium text-zinc-200">Automática al pagar</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Live Real Payment Flow -->
      <section id="flujo" class="mx-auto max-w-6xl px-5 sm:px-8 py-14 border-b border-white/[0.08]">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Así funciona en tu recepción
            </h2>
            <p class="mt-1.5 text-sm text-zinc-400 max-w-xl">
              Gestiona la membresía a la izquierda y observa cómo cambia la credencial digital del miembro a la derecha al instante.
            </p>
          </div>
          @if (summary(); as s) {
            <span
              class="self-start sm:self-auto inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0"
              [class]="
                s.pey_configurado
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              "
            >
              <span
                class="h-1.5 w-1.5 rounded-full"
                [class]="s.pey_configurado ? 'bg-emerald-400' : 'bg-amber-400'"
              ></span>
              {{ s.pey_configurado ? 'Cobros CoDi® en producción' : 'Entorno de pruebas' }}
            </span>
          }
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left: Reception Console -->
          <div class="lg:col-span-7 rounded-2xl border border-white/[0.09] bg-[#111114] overflow-hidden">
            <div class="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 class="text-sm font-semibold text-white">Vista de recepción</h3>
                <p class="text-xs text-zinc-500 mt-0.5">Cuenta de prueba real configurada a $1.00 MXN</p>
              </div>
              <a
                routerLink="/clientes"
                class="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Ver todos los clientes →
              </a>
            </div>

            @if (acceso(); as a) {
              <div class="p-6 space-y-6">
                <!-- Member Header -->
                <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.06]">
                  <div>
                    <p class="text-lg font-bold text-white">{{ a.nombre }}</p>
                    <p class="text-xs text-zinc-400 mt-0.5">{{ a.plan_servicio }}</p>
                  </div>
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                    [class]="
                      isBlocked()
                        ? 'border-red-500/40 bg-red-500/15 text-red-300'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    "
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      [class]="isBlocked() ? 'bg-red-400' : 'bg-emerald-400'"
                    ></span>
                    {{ a.estatus }}
                  </span>
                </div>

                <!-- Key Fields -->
                <div class="grid grid-cols-3 gap-4">
                  <div>
                    <span class="block text-xs text-zinc-500">Mensualidad</span>
                    <span class="mt-1 block font-mono text-base font-semibold text-white tabular-nums">
                      {{ a.monto | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                    </span>
                  </div>
                  <div>
                    <span class="block text-xs text-zinc-500">Fecha de corte</span>
                    <span class="mt-1 block font-mono text-base font-semibold text-zinc-200 tabular-nums">
                      {{ a.fecha_corte | date: 'dd MMM yyyy' : 'UTC' }}
                    </span>
                  </div>
                  <div>
                    <span class="block text-xs text-zinc-500">Acceso</span>
                    <span
                      class="mt-1 block text-sm font-semibold"
                      [class]="isBlocked() ? 'text-red-400' : 'text-emerald-400'"
                    >
                      {{ isBlocked() ? 'Bloqueado' : 'Habilitado' }}
                    </span>
                  </div>
                </div>

                <!-- Real Actions -->
                <div class="space-y-2.5 pt-2">
                  <button
                    type="button"
                    [disabled]="busy()"
                    (click)="marcarVencida()"
                    class="w-full flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-sm font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                  >
                    <span>1. Marcar membresía vencida</span>
                    <span class="text-xs text-red-300">Pausa el acceso</span>
                  </button>

                  <button
                    type="button"
                    [disabled]="busy()"
                    (click)="generarCobro()"
                    class="w-full flex items-center justify-between rounded-lg bg-emerald-500 px-4 py-3 text-left text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
                  >
                    <span>2. Generar código QR CoDi®</span>
                    <span class="text-xs text-emerald-950 font-medium">Cobro real de $1.00</span>
                  </button>
                </div>

                <!-- Real Bank Payment Guide -->
                <div class="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-4 space-y-1.5">
                  <p class="text-xs font-semibold text-white">3. Escanea el código desde tu app bancaria</p>
                  <p class="text-xs text-zinc-400 leading-relaxed">
                    Abre la sección <strong class="text-zinc-200 font-medium">CoDi®</strong> en tu banco mexicano (BBVA, Banorte, Santander, Citibanamex, HSBC, etc.) y escanea el QR de la derecha. Al confirmar la transferencia de $1.00 MXN, el pase cambia a verde automáticamente y se registra el folio en <a routerLink="/bitacora" class="text-emerald-400 hover:underline">Bitácora</a>.
                  </p>
                </div>
              </div>
            } @else {
              <div class="p-8 text-center text-sm text-zinc-500">
                Cargando datos de la membresía...
              </div>
            }
          </div>

          <!-- Right: Mobile Pass Preview -->
          <div class="lg:col-span-5 flex flex-col items-center">
            <div class="w-full max-w-[330px] rounded-[2.25rem] border-[6px] border-zinc-800 bg-[#09090B] p-3 shadow-2xl">
              <div class="mx-auto mb-3 h-1.5 w-16 rounded-full bg-zinc-800"></div>

              @if (acceso(); as a) {
                <div
                  class="rounded-[1.6rem] overflow-hidden border transition-colors duration-500"
                  [class]="
                    isBlocked()
                      ? 'border-red-500/40 bg-[#141418]'
                      : 'border-emerald-500/40 bg-[#141418]'
                  "
                >
                  <!-- Pass Status Header -->
                  <div
                    class="px-5 py-4 text-center transition-colors duration-500"
                    [class]="isBlocked() ? 'bg-[#DC2626] text-white' : 'bg-[#10B981] text-zinc-950'"
                  >
                    <p class="text-sm font-extrabold tracking-tight">
                      {{ isBlocked() ? 'ACCESO BLOQUEADO' : 'ACCESO ACTIVO' }}
                    </p>
                    <p
                      class="text-xs mt-0.5 font-medium"
                      [class]="isBlocked() ? 'text-red-100' : 'text-emerald-950'"
                    >
                      {{ isBlocked() ? 'Pago pendiente' : 'Membresía vigente' }}
                    </p>
                  </div>

                  <!-- Pass Body -->
                  <div class="p-5 space-y-4 text-center">
                    <div>
                      <p class="text-base font-bold text-white">{{ a.nombre }}</p>
                      <p class="text-xs text-zinc-400 mt-0.5">{{ a.plan_servicio }}</p>
                    </div>

                    @if (isBlocked()) {
                      <div class="rounded-xl bg-white p-3.5">
                        @if (a.cobro_pendiente?.qr_image_data; as qrImg) {
                          <img
                            [src]="qrImg"
                            alt="Código QR CoDi"
                            class="mx-auto h-44 w-44 object-contain"
                          />
                        } @else {
                          <div class="h-44 flex items-center justify-center text-xs text-zinc-500">
                            Genera un cobro CoDi® desde el panel
                          </div>
                        }
                        <p class="mt-2 font-mono text-sm font-bold text-zinc-950 tabular-nums">
                          {{ (a.cobro_pendiente?.monto ?? a.monto) | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }} MXN
                        </p>
                        <p class="text-[11px] text-zinc-600">Escanea con tu app bancaria (CoDi®)</p>
                      </div>
                      <p class="text-[11px] text-zinc-400">
                        Se desbloquea automáticamente al confirmar el pago
                      </p>
                    } @else {
                      <div class="rounded-xl bg-white p-3.5">
                        <img
                          [src]="a.pass_qr_image"
                          alt="Código de entrada"
                          class="mx-auto h-44 w-44 object-contain"
                        />
                        <p class="mt-2 text-xs font-semibold text-zinc-900">
                          Muestra en recepción para entrar
                        </p>
                      </div>
                      <div class="flex items-center justify-between text-xs border-t border-white/[0.08] pt-3">
                        <span class="text-zinc-500">Vigente hasta</span>
                        <span class="font-mono font-semibold text-emerald-400 tabular-nums">
                          {{ a.fecha_corte | date: 'dd MMM yyyy' : 'UTC' }}
                        </span>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>

            <a
              [routerLink]="['/mi-acceso', demoToken]"
              target="_blank"
              class="mt-4 text-xs text-zinc-400 hover:text-white underline underline-offset-4 transition-colors"
            >
              Abrir credencial móvil en pantalla completa
            </a>
          </div>
        </div>
      </section>

      <!-- Real Production Summary + Latest Verified Payment -->
      <section class="mx-auto max-w-6xl px-5 sm:px-8 py-14 border-b border-white/[0.08]">
        <div class="max-w-2xl mb-8">
          <h2 class="text-2xl font-bold tracking-tight text-white">
            Pagos reales sin intermediarios
          </h2>
          <p class="mt-1.5 text-sm text-zinc-400">
            Conectado directamente a la red CoDi® de Banxico a través de la API de pey, con liquidación inmediata en pesos mexicanos.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] bg-[#111114]">
          <div class="p-5">
            <span class="block text-xs text-zinc-500">Método de pago</span>
            <span class="mt-1.5 block text-sm font-semibold text-white">CoDi® cuenta a cuenta</span>
            <span class="mt-1 block text-xs text-zinc-500">Directo a tu cuenta bancaria</span>
          </div>
          <div class="p-5">
            <span class="block text-xs text-zinc-500">Comisión por transacción</span>
            <span class="mt-1.5 block font-mono text-sm font-semibold text-emerald-400">0.00% ($0.00 MXN)</span>
            <span class="mt-1 block text-xs text-zinc-500">Vs. 3.6% + IVA en tarjetas</span>
          </div>
          <div class="p-5">
            <span class="block text-xs text-zinc-500">Confirmación</span>
            <span class="mt-1.5 block text-sm font-semibold text-white">Firma criptográfica</span>
            <span class="mt-1 block text-xs text-zinc-500">Validación Standard Webhooks</span>
          </div>
          <div class="p-5">
            <span class="block text-xs text-zinc-500">Experiencia del miembro</span>
            <span class="mt-1.5 block text-sm font-semibold text-white">Sin apps ni contraseñas</span>
            <span class="mt-1 block text-xs text-zinc-500">Acceso directo con enlace único</span>
          </div>
        </div>

        @if (latestVerifiedPayment(); as ev) {
          <div class="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-0.5">
              <div class="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                <span>Último pago verificado · {{ ev.created_at | date: 'dd MMM yyyy HH:mm:ss' }}</span>
              </div>
              <p class="text-sm font-semibold text-white">
                {{ ev.cliente_nombre }} ·
                <span class="font-mono text-emerald-300">
                  {{ (ev.monto ?? 0) | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }} MXN
                </span>
              </p>
            </div>
            <div class="text-left sm:text-right font-mono text-xs">
              <span class="block text-zinc-400 font-sans">Folio de rastreo Banxico</span>
              <span class="text-emerald-300 font-semibold break-all">{{ ev.folio_rastreo || 'Verificado' }}</span>
            </div>
          </div>
        }
      </section>

      <!-- 4-Step Sequence -->
      <section class="mx-auto max-w-6xl px-5 sm:px-8 py-14">
        <h2 class="text-2xl font-bold tracking-tight text-white mb-8">
          Cómo opera Kobra
        </h2>

        <ol class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <li class="border-t border-white/15 pt-4 space-y-2">
            <span class="font-mono text-xs text-emerald-400">01</span>
            <h3 class="text-base font-semibold text-white">Detección de corte</h3>
            <p class="text-sm text-zinc-400 leading-relaxed">
              Si la fecha de corte vence sin pago registrado, la membresía cambia a vencida y el pase se pausa.
            </p>
          </li>
          <li class="border-t border-white/15 pt-4 space-y-2">
            <span class="font-mono text-xs text-emerald-400">02</span>
            <h3 class="text-base font-semibold text-white">Cobro CoDi® en un clic</h3>
            <p class="text-sm text-zinc-400 leading-relaxed">
              Desde el panel se emite un código QR oficial de Banxico que aparece al instante en el pase del cliente.
            </p>
          </li>
          <li class="border-t border-white/15 pt-4 space-y-2">
            <span class="font-mono text-xs text-emerald-400">03</span>
            <h3 class="text-base font-semibold text-white">Conciliación verificada</h3>
            <p class="text-sm text-zinc-400 leading-relaxed">
              Cuando el miembro paga desde su banco, Kobra valida la firma criptográfica del webhook y guarda el folio.
            </p>
          </li>
          <li class="border-t border-white/15 pt-4 space-y-2">
            <span class="font-mono text-xs text-emerald-400">04</span>
            <h3 class="text-base font-semibold text-white">Reactivación inmediata</h3>
            <p class="text-sm text-zinc-400 leading-relaxed">
              Se suman 30 días de vigencia y el pase digital vuelve a verde al instante sin recargar la pantalla.
            </p>
          </li>
        </ol>
      </section>

      <!-- Footer -->
      <footer class="border-t border-white/[0.08] py-8">
        <div class="mx-auto max-w-6xl px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>Kobra · Equipo Aguascracks · Hackatón México 2026</span>
          <span>Cobranza automatizada con CoDi® · 0% comisión</span>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent implements OnInit {
  private readonly api = inject(KobraApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly demoToken = 'kbr-sofia-demo01';
  readonly acceso = signal<AccesoCliente | null>(null);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly latestVerifiedPayment = signal<LiveFeedEvent | null>(null);
  readonly busy = signal<boolean>(false);

  readonly isBlocked = computed(() => this.acceso()?.estatus === 'Vencido');

  ngOnInit(): void {
    this.loadDemo();
    this.realtime
      .watchToken(this.demoToken)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => {
        if (
          msg.event === 'pago_conciliado' ||
          msg.event === 'cliente_actualizado' ||
          msg.event === 'cobro_generado'
        ) {
          if (msg.event === 'cobro_generado' && msg['cobro']) {
            const newCobro = msg['cobro'] as Cobro;
            this.acceso.update((prev) => (prev ? { ...prev, cobro_pendiente: newCobro } : prev));
          } else {
            this.loadDemo();
          }
        }
      });
  }

  private loadDemo(): void {
    this.api.getAccesoCliente(this.demoToken).subscribe({
      next: (data) => this.acceso.set(data),
      error: () => {},
    });
    this.api.getDashboardSummary().subscribe({
      next: (s) => this.summary.set(s),
      error: () => {},
    });
    this.api.getDashboardFeed().subscribe({
      next: (events) => {
        const verified = events.find((e) => e.webhook_verificado && e.estatus_evento === 'conciliado') ?? null;
        this.latestVerifiedPayment.set(verified);
      },
      error: () => {},
    });
  }

  marcarVencida(): void {
    const a = this.acceso();
    if (!a) return;
    this.busy.set(true);
    this.api.simularVencimiento(a.cliente_id).subscribe({
      next: () => {
        this.busy.set(false);
        this.loadDemo();
        this.toast.show('Membresía vencida', 'warning', 'El acceso quedó pausado hasta recibir el pago.');
      },
      error: () => {
        this.busy.set(false);
        this.toast.show('No se pudo actualizar el estatus', 'danger');
      },
    });
  }

  generarCobro(): void {
    const a = this.acceso();
    if (!a) return;
    this.busy.set(true);
    this.api.generarCobroCodi(a.cliente_id).subscribe({
      next: () => {
        this.busy.set(false);
        this.loadDemo();
        this.toast.show('Código CoDi® generado', 'success', 'Ya está listo para escanear en el pase móvil.');
      },
      error: () => {
        this.busy.set(false);
        this.toast.show('No se pudo generar el cobro', 'danger');
      },
    });
  }
}
