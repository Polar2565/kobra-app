import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: 'success' | 'danger' | 'info' | 'warning';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<ToastItem[]>([]);

  show(
    title: string,
    variant: ToastItem['variant'] = 'info',
    description?: string,
    durationMs = 4200
  ): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, title, description, variant }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
