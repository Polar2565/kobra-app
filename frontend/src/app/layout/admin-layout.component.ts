import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { KobraLogoComponent } from '../components/kobra-logo.component';
import { RealtimeService } from '../services/realtime.service';

@Component({
  selector: 'kbr-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, KobraLogoComponent],
  template: `
    <div class="min-h-screen bg-[#09090B] text-zinc-50 flex flex-col lg:flex-row">
      <!-- Desktop Sidebar / Mobile Header -->
      <aside
        class="w-full lg:w-60 lg:min-h-screen shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0B0B0E] flex flex-col justify-between"
      >
        <div>
          <!-- Brand Header -->
          <div class="flex items-center justify-between px-5 py-4 lg:py-5 border-b border-white/[0.06]">
            <a routerLink="/" class="flex items-center gap-2.5 group">
              <div class="h-8 w-8 rounded-lg bg-[#111114] border border-white/10 flex items-center justify-center">
                <kbr-logo variant="mark" size="sm" />
              </div>
              <div class="flex flex-col">
                <span class="text-[15px] font-bold tracking-tight text-white leading-none">Kobra</span>
                <span class="text-[11px] text-zinc-500 mt-0.5 leading-none">Cobranza instantánea</span>
              </div>
            </a>

            <!-- Mobile connection indicator -->
            <div class="flex lg:hidden items-center gap-1.5 text-xs">
              <span
                class="h-2 w-2 rounded-full"
                [class.bg-emerald-400]="realtime.connected()"
                [class.bg-zinc-600]="!realtime.connected()"
              ></span>
              <span [class.text-zinc-300]="realtime.connected()" [class.text-zinc-500]="!realtime.connected()">
                {{ realtime.connected() ? 'Sincronizado' : 'Conectando...' }}
              </span>
            </div>
          </div>

          <!-- Navigation -->
          <nav class="flex lg:flex-col gap-1 p-3 overflow-x-auto" aria-label="Navegación principal">
            <a
              routerLink="/dashboard"
              routerLinkActive="bg-white/[0.07] text-white border-white/[0.1]"
              [routerLinkActiveOptions]="{ exact: true }"
              class="flex items-center gap-2.5 rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors whitespace-nowrap"
            >
              <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
              </svg>
              <span>Resumen</span>
            </a>

            <a
              routerLink="/clientes"
              routerLinkActive="bg-white/[0.07] text-white border-white/[0.1]"
              class="flex items-center gap-2.5 rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors whitespace-nowrap"
            >
              <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
              <span>Clientes</span>
            </a>

            <a
              routerLink="/bitacora"
              routerLinkActive="bg-white/[0.07] text-white border-white/[0.1]"
              class="flex items-center gap-2.5 rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors whitespace-nowrap"
            >
              <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
              </svg>
              <span>Bitácora</span>
            </a>
          </nav>
        </div>

        <!-- Desktop Status Footer -->
        <div class="hidden lg:block p-4 border-t border-white/[0.06]">
          <div class="rounded-lg bg-[#111114] border border-white/[0.07] px-3 py-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-medium text-zinc-400">Estado del sistema</span>
              <span class="flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap">
                <span
                  class="h-1.5 w-1.5 rounded-full"
                  [class.bg-emerald-400]="realtime.connected()"
                  [class.bg-amber-400]="!realtime.connected()"
                ></span>
                <span [class.text-emerald-400]="realtime.connected()" [class.text-amber-400]="!realtime.connected()">
                  {{ realtime.connected() ? 'Sincronizado' : 'Conectando' }}
                </span>
              </span>
            </div>
            <p class="mt-1 text-[11px] text-zinc-500">
              Cobros CoDi® · 0% comisión
            </p>
          </div>
        </div>
      </aside>

      <!-- Main Workspace Content -->
      <main class="flex-1 min-w-0">
        <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
})
export class AdminLayoutComponent implements OnInit {
  readonly realtime = inject(RealtimeService);

  ngOnInit(): void {
    this.realtime.connectGlobal();
  }
}
