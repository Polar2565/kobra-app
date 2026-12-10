import { Component, inject } from '@angular/core';
import { ToastItem, ToastService } from '../services/toast.service';

@Component({
  selector: 'kbr-toast-container',
  standalone: true,
  template: `
    <div
      class="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 pointer-events-none"
      aria-live="polite"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border bg-[#111114]/95 px-4 py-3 text-sm backdrop-blur-md transition-all animate-scale-pop"
          [class]="borderClass(toast.variant)"
        >
          <div class="flex items-start gap-2.5 min-w-0">
            <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" [class]="dotClass(toast.variant)"></span>
            <div class="min-w-0">
              <p class="font-medium text-zinc-100 leading-snug">{{ toast.title }}</p>
              @if (toast.description) {
                <p class="mt-0.5 text-xs text-zinc-400 leading-relaxed">{{ toast.description }}</p>
              }
            </div>
          </div>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="shrink-0 rounded-md p-1 text-zinc-500 hover:bg-white/5 hover:text-zinc-200 transition-colors"
            aria-label="Cerrar notificación"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path
                d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
              />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  borderClass(variant: ToastItem['variant']): string {
    switch (variant) {
      case 'success':
        return 'border-emerald-500/40';
      case 'danger':
        return 'border-red-500/40';
      case 'warning':
        return 'border-amber-500/40';
      default:
        return 'border-white/15';
    }
  }

  dotClass(variant: ToastItem['variant']): string {
    switch (variant) {
      case 'success':
        return 'bg-emerald-400';
      case 'danger':
        return 'bg-red-400';
      case 'warning':
        return 'bg-amber-400';
      default:
        return 'bg-zinc-300';
    }
  }
}
