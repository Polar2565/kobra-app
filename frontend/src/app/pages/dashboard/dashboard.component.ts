import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ActividadCRM, DashboardSummary, LiveFeedEvent } from '../../models/kobra.models';
import { KobraApiService } from '../../services/kobra-api.service';
import { RealtimeService } from '../../services/realtime.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'kbr-dashboard',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <div class="space-y-7">
      <!-- Header -->
      <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-white">Resumen general</h1>
          <p class="mt-1 text-sm text-zinc-400">
            Control de membresías, cobranza CoDi® y estado de accesos de tu negocio.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          @if (summary(); as s) {
            @if (!s.pey_configurado) {
              <span
                class="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 whitespace-nowrap"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                Entorno de pruebas
              </span>
            } @else {
              <span
                class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 whitespace-nowrap"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                Cobros CoDi® activos
              </span>
            }
          }
          <a
            routerLink="/clientes"
            class="inline-flex items-center gap-2 rounded-lg bg-white text-zinc-950 px-3.5 py-1.5 text-xs font-semibold hover:bg-zinc-200 transition-colors"
          >
            Ver clientes
          </a>
        </div>
      </header>

      <!-- 3 KPI Cards -->
      @if (loading()) {
        <section class="grid grid-cols-1 gap-4 md:grid-cols-3">
          @for (i of [1, 2, 3]; track i) {
            <div class="kobra-card rounded-xl p-5 animate-pulse space-y-3">
              <div class="h-3.5 w-28 rounded bg-white/10"></div>
              <div class="h-9 w-36 rounded bg-white/10"></div>
              <div class="h-3 w-44 rounded bg-white/[0.06]"></div>
            </div>
          }
        </section>
      } @else {
        @if (summary(); as s) {
          <section class="grid grid-cols-1 gap-4 md:grid-cols-3">
            <!-- KPI 1: Clientes Activos -->
            <article class="kobra-card rounded-xl p-5 flex flex-col justify-between">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium text-zinc-400">Clientes activos</span>
                <span class="inline-flex h-2 w-2 rounded-full bg-emerald-400"></span>
              </div>
              <div class="mt-4 flex items-baseline gap-2.5">
                <span class="font-mono text-4xl font-semibold tracking-tight text-white tabular-nums">
                  {{ s.clientes_activos }}
                </span>
                <span class="text-xs text-zinc-500">
                  {{ s.clientes_por_vencer }} por vencer
                </span>
              </div>
              <p class="mt-3 text-xs text-zinc-500">
                Pases digitales habilitados para acceso inmediato.
              </p>
            </article>

            <!-- KPI 2: Vencidos / Por Cobrar -->
            <article class="kobra-card rounded-xl p-5 flex flex-col justify-between">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium text-zinc-400">Vencidos / Por cobrar</span>
                <span
                  class="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-medium tabular-nums"
                  [class]="s.clientes_vencidos > 0 ? 'bg-red-500/15 text-red-400' : 'bg-zinc-800 text-zinc-400'"
                >
                  {{ s.clientes_vencidos }} {{ s.clientes_vencidos === 1 ? 'vencido' : 'vencidos' }}
                </span>
              </div>
              <div class="mt-4 flex items-baseline gap-2">
                <span class="font-mono text-4xl font-semibold tracking-tight text-white tabular-nums">
                  {{ s.monto_por_cobrar | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                </span>
                <span class="font-mono text-xs text-zinc-500">MXN</span>
              </div>
              <p class="mt-3 text-xs text-zinc-500">
                Saldo pendiente en cuentas vencidas y por vencer.
              </p>
            </article>

            <!-- KPI 3: Total Cobrado ($0 comisión) -->
            <article class="kobra-card rounded-xl p-5 flex flex-col justify-between border-emerald-500/20">
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-zinc-400">Total cobrado</span>
                <span
                  class="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300"
                >
                  $0 comisión CoDi
                </span>
              </div>
              <div class="mt-4 flex items-baseline gap-2">
                <span class="font-mono text-4xl font-semibold tracking-tight text-emerald-400 tabular-nums">
                  {{ s.total_cobrado | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                </span>
                <span class="font-mono text-xs text-zinc-500">MXN</span>
              </div>
              <p class="mt-3 text-xs text-zinc-400 tabular-nums">
                {{ s.cobros_conciliados }}
                {{ s.cobros_conciliados === 1 ? 'cobro conciliado' : 'cobros conciliados' }} ·
                <span class="text-emerald-400/90">
                  Ahorro est. {{ s.ahorro_comisiones_estimado | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                </span>
              </p>
            </article>
          </section>
        }
      }

      <!-- Recent Payments Feed -->
      <section class="kobra-card rounded-xl overflow-hidden">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] px-5 py-4">
          <div class="flex items-center gap-2.5">
            <h2 class="text-sm font-semibold text-white">Pagos recibidos</h2>
            <span class="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-400">
              Actualización automática
            </span>
          </div>
          <a routerLink="/bitacora" class="text-xs font-medium text-zinc-400 hover:text-white transition-colors">
            Ver auditoría completa →
          </a>
        </div>

        @if (loading()) {
          <div class="divide-y divide-white/[0.06]">
            @for (row of [1, 2, 3, 4]; track row) {
              <div class="flex items-center justify-between px-5 py-4 animate-pulse">
                <div class="flex items-center gap-3">
                  <div class="h-4 w-16 rounded bg-white/10"></div>
                  <div class="h-4 w-40 rounded bg-white/10"></div>
                </div>
                <div class="h-5 w-24 rounded bg-white/10"></div>
              </div>
            }
          </div>
        } @else if (feed().length === 0) {
          <div class="px-6 py-12 text-center">
            <p class="text-sm font-medium text-zinc-200">Aún no hay pagos acreditados</p>
            <p class="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
              Cuando un miembro liquide su mensualidad con CoDi®, el pago aparecerá aquí con su folio bancario y su acceso se reactivará automáticamente.
            </p>
            <a
              routerLink="/clientes"
              class="mt-4 inline-flex items-center rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] transition-colors"
            >
              Ir a Clientes para emitir un cobro
            </a>
          </div>
        } @else {
          <ul class="divide-y divide-white/[0.06]" role="log" aria-live="polite">
            @for (item of feed(); track item.id) {
              <li
                class="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-white/[0.02] transition-colors"
                [class.animate-feed-entry]="item.isNew"
              >
                <div class="flex items-start sm:items-center gap-3.5 min-w-0">
                  <span class="font-mono text-xs text-zinc-500 tabular-nums shrink-0 mt-0.5 sm:mt-0">
                    {{ item.created_at | date: 'HH:mm:ss' }}
                  </span>

                  <span
                    class="h-2 w-2 rounded-full shrink-0 mt-1.5 sm:mt-0"
                    [class]="item.webhook_verificado && item.estatus_evento === 'conciliado' ? 'bg-emerald-400' : 'bg-red-400'"
                  ></span>

                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-sm font-medium text-zinc-100 truncate">
                        {{ item.cliente_nombre }}
                      </span>
                      @if (item.folio_rastreo) {
                        <span class="rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
                          Folio {{ item.folio_rastreo }}
                        </span>
                      }
                    </div>
                    <p class="text-xs text-zinc-500 mt-0.5">
                      {{ item.webhook_verificado ? 'Transferencia CoDi® confirmada' : 'Intento de notificación rechazado' }}
                    </p>
                  </div>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-3 pl-7 sm:pl-0 shrink-0">
                  @if (item.monto !== null && item.monto !== undefined) {
                    <span
                      class="font-mono text-sm font-semibold tabular-nums"
                      [class]="item.webhook_verificado ? 'text-emerald-400' : 'text-zinc-400'"
                    >
                      {{ item.webhook_verificado ? '+' : '' }}{{ item.monto | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                    </span>
                  }

                  @if (item.webhook_verificado) {
                    <span
                      class="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                    >
                      <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                        <path
                          fill-rule="evenodd"
                          d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                          clip-rule="evenodd"
                        />
                      </svg>
                      Acreditado
                    </span>
                  } @else {
                    <span
                      class="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-300"
                    >
                      Rechazado
                    </span>
                  }
                </div>
              </li>
            }
          </ul>
        }
      </section>

      <!-- Recent Activity -->
      <section class="kobra-card rounded-xl overflow-hidden">
        <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 class="text-sm font-semibold text-white">Actividad reciente</h2>
          <span class="text-xs text-zinc-500">
            Historial operativo de membresías y cobros
          </span>
        </div>

        @if (actividades().length === 0) {
          <div class="px-6 py-10 text-center text-xs text-zinc-500">
            Sin movimientos registrados todavía.
          </div>
        } @else {
          <ul class="divide-y divide-white/[0.06]">
            @for (act of actividades(); track act.id) {
              <li class="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-white/[0.02] transition-colors">
                <div class="flex items-start sm:items-center gap-3 min-w-0">
                  <span class="font-mono text-xs text-zinc-500 tabular-nums shrink-0 mt-0.5 sm:mt-0">
                    {{ act.created_at | date: 'dd/MM HH:mm' }}
                  </span>
                  <span
                    class="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium shrink-0"
                    [class]="activityBadgeClass(act.tipo_evento)"
                  >
                    {{ activityLabel(act.tipo_evento) }}
                  </span>
                  <div class="min-w-0">
                    <span class="text-sm font-medium text-zinc-100">{{ act.cliente_nombre }}</span>
                    <p class="text-xs text-zinc-400 mt-0.5">{{ act.descripcion }}</p>
                  </div>
                </div>
              </li>
            }
          </ul>
        }
      </section>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(KobraApiService);
  readonly realtime = inject(RealtimeService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal<boolean>(true);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly feed = signal<LiveFeedEvent[]>([]);
  readonly actividades = signal<ActividadCRM[]>([]);

  ngOnInit(): void {
    this.loadInitialData();
    this.subscribeRealtime();
  }

  private loadInitialData(): void {
    this.loading.set(true);
    this.api.getDashboardSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('No se pudo cargar el resumen', 'danger', 'Verifica que el backend esté activo.');
      },
    });

    this.api.getDashboardFeed().subscribe({
      next: (events) => this.feed.set(events),
      error: () => {},
    });

    this.refreshActividad();
  }

  private refreshSummary(): void {
    this.api.getDashboardSummary().subscribe({
      next: (data) => this.summary.set(data),
    });
  }

  private refreshActividad(): void {
    this.api.getActividadCRM().subscribe({
      next: (items) => this.actividades.set(items.slice(0, 15)),
      error: () => {},
    });
  }

  activityLabel(tipo: string): string {
    switch (tipo) {
      case 'PAGO_CONFIRMADO':
        return 'Pago recibido';
      case 'ACCESO_REACTIVADO':
        return 'Acceso habilitado';
      case 'CORTE_SIMULADO':
        return 'Membresía vencida';
      case 'COBRO_GENERADO':
        return 'Cobro emitido';
      default:
        return tipo;
    }
  }

  activityBadgeClass(tipo: string): string {
    switch (tipo) {
      case 'PAGO_CONFIRMADO':
      case 'ACCESO_REACTIVADO':
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
      case 'CORTE_SIMULADO':
        return 'border-red-500/30 bg-red-500/10 text-red-300';
      default:
        return 'border-white/15 bg-white/[0.04] text-zinc-300';
    }
  }

  private subscribeRealtime(): void {
    this.realtime
      .connectGlobal()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => {
        if (msg.event === 'pago_conciliado') {
          this.refreshSummary();
          this.refreshActividad();
          const newEvent: LiveFeedEvent = {
            id: Number(msg['log_id'] ?? Date.now()),
            tipo: String(msg['event_type'] ?? 'codi.qr.payment_received'),
            cliente_nombre: String(msg['cliente_nombre'] ?? 'Cliente'),
            monto: (msg['monto'] as string | number) ?? null,
            folio_rastreo: (msg['folio_rastreo'] as string) ?? null,
            webhook_verificado: true,
            estatus_evento: 'conciliado',
            created_at: String(msg['paid_at'] ?? msg.timestamp ?? new Date().toISOString()),
            isNew: true,
          };
          this.feed.update((items) => [newEvent, ...items.filter((i) => i.id !== newEvent.id)].slice(0, 30));
          this.toast.show(
            `Pago conciliado · ${newEvent.cliente_nombre}`,
            'success',
            `$${Number(newEvent.monto ?? 0).toFixed(2)} MXN acreditado con $0 comisión.`
          );
        } else if (msg.event === 'cliente_actualizado' || msg.event === 'cobro_generado') {
          this.refreshSummary();
          this.refreshActividad();
        } else if (msg.event === 'webhook_recibido') {
          const isValid = Boolean(msg['firma_valida']);
          const newEvent: LiveFeedEvent = {
            id: Number(msg['log_id'] ?? Date.now()),
            tipo: String(msg['event_type'] ?? 'webhook.received'),
            cliente_nombre: String(msg['cliente_nombre'] ?? 'Solicitud externa'),
            monto: (msg['monto'] as string | number) ?? null,
            folio_rastreo: (msg['folio_rastreo'] as string) ?? null,
            webhook_verificado: isValid,
            estatus_evento: isValid ? 'conciliado' : 'rechazado',
            created_at: String(msg['created_at'] ?? msg.timestamp ?? new Date().toISOString()),
            isNew: true,
          };
          this.feed.update((items) => [newEvent, ...items.filter((i) => i.id !== newEvent.id)].slice(0, 30));
          if (!isValid) {
            this.toast.show(
              'Webhook bloqueado por firma inválida',
              'danger',
              'Registrado en la bitácora de auditoría (HTTP 401).'
            );
          }
        }
      });
  }
}
