import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Cliente, Cobro, EstatusCliente } from '../../models/kobra.models';
import { KobraApiService } from '../../services/kobra-api.service';
import { RealtimeService } from '../../services/realtime.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'kbr-clientes',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-white">Clientes y membresías</h1>
          <p class="mt-1 text-sm text-zinc-400">
            Administra fechas de corte, controla el acceso digital y emite códigos de cobro CoDi®.
          </p>
        </div>
        <div class="text-xs font-mono text-zinc-500 tabular-nums">
          {{ filteredClientes().length }} de {{ clientes().length }} miembros
        </div>
      </header>

      <!-- Search & Filter Bar -->
      <section class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative w-full sm:max-w-xs">
          <svg
            class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fill-rule="evenodd"
              d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
              clip-rule="evenodd"
            />
          </svg>
          <input
            type="search"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
            placeholder="Buscar cliente o plan..."
            class="w-full rounded-lg border border-white/[0.1] bg-[#111114] py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por estatus">
          @for (tab of statusTabs; track tab) {
            <button
              type="button"
              (click)="selectedStatus.set(tab)"
              class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
              [class]="
                selectedStatus() === tab
                  ? 'bg-white/10 text-white border-white/20'
                  : 'bg-transparent text-zinc-400 border-white/[0.07] hover:text-zinc-200'
              "
            >
              {{ tab }}
            </button>
          }
        </div>
      </section>

      <!-- Table -->
      <section class="kobra-card rounded-xl overflow-hidden">
        @if (loading()) {
          <div class="divide-y divide-white/[0.06] p-4 space-y-3">
            @for (row of [1, 2, 3, 4, 5]; track row) {
              <div class="flex items-center justify-between py-2 animate-pulse">
                <div class="space-y-2">
                  <div class="h-4 w-44 rounded bg-white/10"></div>
                  <div class="h-3 w-32 rounded bg-white/[0.06]"></div>
                </div>
                <div class="h-7 w-40 rounded bg-white/10"></div>
              </div>
            }
          </div>
        } @else if (filteredClientes().length === 0) {
          <div class="px-6 py-14 text-center">
            <p class="text-sm font-medium text-zinc-200">Sin clientes para este filtro</p>
            <p class="mt-1 text-xs text-zinc-500">
              Ajusta el término de búsqueda o selecciona el filtro "Todos".
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-white/[0.08] text-xs font-medium text-zinc-400 bg-white/[0.015]">
                  <th class="px-4 py-3">Cliente</th>
                  <th class="px-3 py-3">Plan / Servicio</th>
                  <th class="px-3 py-3 text-right">Monto</th>
                  <th class="px-3 py-3">Corte</th>
                  <th class="px-3 py-3">Estatus</th>
                  <th class="px-3 py-3">Pase móvil</th>
                  <th class="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/[0.06] text-sm">
                @for (cliente of filteredClientes(); track cliente.id) {
                  <tr class="hover:bg-white/[0.02] transition-colors">
                    <td class="px-4 py-3.5">
                      <div class="font-medium text-zinc-100">{{ cliente.nombre }}</div>
                      <div class="text-xs text-zinc-500 font-mono mt-0.5">
                        {{ cliente.email || cliente.telefono || 'Sin contacto' }}
                      </div>
                    </td>

                    <td class="px-3 py-3.5 text-zinc-300 text-xs">
                      {{ cliente.plan_servicio }}
                    </td>

                    <td class="px-3 py-3.5 text-right font-mono font-medium text-zinc-100 tabular-nums whitespace-nowrap">
                      {{ cliente.monto | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
                    </td>

                    <td class="px-3 py-3.5 font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                      {{ cliente.fecha_corte | date: 'dd MMM yyyy' : 'UTC' }}
                    </td>

                    <td class="px-3 py-3.5 whitespace-nowrap">
                      <span
                        class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                        [class]="statusBadgeClass(cliente.estatus)"
                      >
                        <span class="h-1.5 w-1.5 rounded-full" [class]="statusDotClass(cliente.estatus)"></span>
                        {{ cliente.estatus }}
                      </span>
                    </td>

                    <td class="px-3 py-3.5 whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="copyPassUrl(cliente)"
                          class="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-colors"
                          title="Copiar enlace de pase móvil"
                        >
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                          </svg>
                          Copiar
                        </button>
                        <a
                          [href]="buildPassPath(cliente.access_token)"
                          target="_blank"
                          rel="noopener"
                          class="inline-flex items-center justify-center rounded-md border border-white/10 bg-white/[0.03] p-1.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                          title="Abrir vista móvil en nueva pestaña"
                          aria-label="Abrir vista móvil"
                        >
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                          </svg>
                        </a>
                      </div>
                    </td>

                    <td class="px-4 py-3.5 text-right whitespace-nowrap">
                      <div class="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          [disabled]="busyActionId() === cliente.id"
                          (click)="simularVencimiento(cliente)"
                          class="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                        >
                          Marcar vencido
                        </button>

                        <button
                          type="button"
                          [disabled]="busyActionId() === cliente.id"
                          (click)="generarCobroCodi(cliente)"
                          class="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
                        >
                          {{ busyActionId() === cliente.id ? 'Generando...' : 'Cobrar CoDi' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>

    <!-- Modal: QR CoDi Generado -->
    @if (activeQrModal(); as modal) {
      <div
        class="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        (click)="closeQrModal()"
      >
        <div
          class="kobra-card w-full max-w-md rounded-2xl p-6 space-y-5 animate-scale-pop"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 class="text-lg font-semibold text-white">Cobro CoDi generado</h2>
              <p class="mt-0.5 text-xs text-zinc-400">
                {{ modal.cliente.nombre }} · {{ modal.cliente.plan_servicio }}
              </p>
            </div>
            <button
              type="button"
              (click)="closeQrModal()"
              class="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Cerrar modal"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                  d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
                />
              </svg>
            </button>
          </div>

          @if (modal.cobro.modo_simulacion) {
            <div class="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              QR generado en modo fallback del backend (<span class="font-mono">PEY_API_KEY</span> pendiente). Al configurar tu clave de producción en <span class="font-mono">backend/.env</span>, este mismo botón emite QR reales de Banxico.
            </div>
          }

          <!-- QR Display -->
          <div class="flex flex-col items-center rounded-xl bg-white p-5">
            @if (modal.cobro.qr_image_data) {
              <img
                [src]="modal.cobro.qr_image_data"
                alt="Código QR CoDi para pago"
                class="h-56 w-56 object-contain"
              />
            }
            <div class="mt-3 text-center">
              <p class="font-mono text-xl font-bold text-zinc-950 tabular-nums">
                {{ modal.cobro.monto | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }} MXN
              </p>
              <p class="text-[11px] font-medium text-zinc-600 mt-0.5">
                Escanea con tu app bancaria (CoDi · $0 comisión)
              </p>
            </div>
          </div>

          <!-- Technical Reference Details -->
          <div class="grid grid-cols-2 gap-2.5 rounded-xl bg-[#09090B] border border-white/[0.07] p-3 text-xs">
            <div>
              <span class="text-zinc-500 block">Referencia numérica</span>
              <span class="font-mono text-zinc-100 tabular-nums">{{ modal.cobro.num_ref || '—' }}</span>
            </div>
            <div>
              <span class="text-zinc-500 block">IDC / QR ID</span>
              <span class="font-mono text-zinc-100 tabular-nums">{{ modal.cobro.pey_codi_qr_id || '—' }}</span>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              (click)="copyPassUrl(modal.cliente)"
              class="flex-1 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] transition-colors"
            >
              Copiar enlace móvil
            </button>
            <a
              [href]="buildPassPath(modal.cliente.access_token)"
              target="_blank"
              rel="noopener"
              class="flex-1 text-center rounded-lg bg-emerald-500 px-3.5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              Abrir pase móvil
            </a>
          </div>
        </div>
      </div>
    }
  `,
})
export class ClientesComponent implements OnInit {
  private readonly api = inject(KobraApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusTabs: Array<'Todos' | EstatusCliente> = ['Todos', 'Activo', 'Por vencer', 'Vencido'];
  readonly loading = signal<boolean>(true);
  readonly clientes = signal<Cliente[]>([]);
  readonly searchTerm = signal<string>('');
  readonly selectedStatus = signal<'Todos' | EstatusCliente>('Todos');
  readonly busyActionId = signal<number | null>(null);
  readonly activeQrModal = signal<{ cliente: Cliente; cobro: Cobro } | null>(null);

  readonly filteredClientes = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.selectedStatus();
    return this.clientes().filter((c) => {
      const matchesStatus = status === 'Todos' || c.estatus === status;
      const matchesQuery =
        !query ||
        c.nombre.toLowerCase().includes(query) ||
        c.plan_servicio.toLowerCase().includes(query) ||
        (c.email?.toLowerCase().includes(query) ?? false);
      return matchesStatus && matchesQuery;
    });
  });

  ngOnInit(): void {
    this.fetchClientes();
    this.realtime
      .connectGlobal()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => {
        if (
          msg.event === 'pago_conciliado' ||
          msg.event === 'cliente_actualizado' ||
          msg.event === 'cobro_generado'
        ) {
          this.fetchClientes(false);
          if (msg.event === 'pago_conciliado') {
            const modal = this.activeQrModal();
            if (modal && modal.cliente.id === Number(msg['cliente_id'])) {
              this.activeQrModal.set(null);
            }
          }
        }
      });
  }

  private fetchClientes(showLoader = true): void {
    if (showLoader) this.loading.set(true);
    this.api.getClientes().subscribe({
      next: (list) => {
        this.clientes.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Error al cargar clientes', 'danger', 'Revisa la conexión con el servidor.');
      },
    });
  }

  simularVencimiento(cliente: Cliente): void {
    this.busyActionId.set(cliente.id);
    this.api.simularVencimiento(cliente.id).subscribe({
      next: (updated) => {
        this.clientes.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        this.busyActionId.set(null);
        this.toast.show(
          'Membresía vencida',
          'warning',
          `${updated.nombre} ahora tiene estatus Vencido y su acceso quedó pausado.`
        );
      },
      error: () => {
        this.busyActionId.set(null);
        this.toast.show('No se pudo simular vencimiento', 'danger');
      },
    });
  }

  generarCobroCodi(cliente: Cliente): void {
    this.busyActionId.set(cliente.id);
    this.api.generarCobroCodi(cliente.id).subscribe({
      next: (cobro) => {
        this.busyActionId.set(null);
        this.clientes.update((list) =>
          list.map((c) => (c.id === cliente.id ? { ...c, cobro_pendiente: cobro } : c))
        );
        this.activeQrModal.set({ cliente, cobro });
        this.toast.show(
          'Cobro CoDi generado',
          'success',
          `Orden por $${Number(cobro.monto).toFixed(2)} MXN lista para escanear.`
        );
      },
      error: (err) => {
        this.busyActionId.set(null);
        const detail = err?.error?.detail ?? 'Error al generar orden CoDi.';
        this.toast.show('No se pudo generar el cobro', 'danger', detail);
      },
    });
  }

  closeQrModal(): void {
    this.activeQrModal.set(null);
  }

  buildPassPath(token: string): string {
    return `/mi-acceso/${token}`;
  }

  async copyPassUrl(cliente: Cliente): Promise<void> {
    const fullUrl = `${window.location.origin}/mi-acceso/${cliente.access_token}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      this.toast.show('Enlace copiado', 'info', fullUrl);
    } catch {
      this.toast.show('Copia el enlace manualmente', 'info', fullUrl);
    }
  }

  statusBadgeClass(estatus: EstatusCliente): string {
    switch (estatus) {
      case 'Activo':
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
      case 'Por vencer':
        return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
      case 'Vencido':
        return 'border-red-500/30 bg-red-500/10 text-red-300';
    }
  }

  statusDotClass(estatus: EstatusCliente): string {
    switch (estatus) {
      case 'Activo':
        return 'bg-emerald-400';
      case 'Por vencer':
        return 'bg-amber-400';
      case 'Vencido':
        return 'bg-red-400';
    }
  }
}
