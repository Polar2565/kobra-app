import { Component, computed, input } from '@angular/core';

const SNAKE_PATH =
  'M46.37 88.37L40.33 88.37L39.73 90.19L36.71 90.19L36.71 92L19.18 92L18.58 90.19L15.55 90.19L15.55 88.37L13.74 87.77L13.14 84.75L11.93 84.75L11.93 18.88L13.74 18.88L13.74 15.25L15.55 15.25L15.55 13.44L18.58 13.44L18.58 11.63L26.43 11.63L27.04 9.81L29.45 9.81L28.85 8L40.94 8L40.94 9.81L43.35 9.81L43.35 11.02L46.98 11.02L46.98 18.27L45.17 18.27L45.17 15.86L40.94 15.86L40.33 17.67L37.31 17.67L37.31 19.48L39.12 19.48L39.12 20.69L44.56 20.69L44.56 23.11L30.06 23.11L30.06 21.29L27.04 21.29L27.04 19.48L22.81 19.48L22.81 21.29L20.99 21.29L20.99 26.73L16.76 26.73L16.76 29.76L20.99 29.76L20.99 35.19L16.76 35.8L16.76 38.82L20.99 38.82L20.99 44.26L16.76 44.86L16.76 47.28L20.99 47.28L20.99 53.32L16.76 53.32L17.37 56.95L20.99 56.95L20.99 62.39L16.76 62.39L16.76 66.01L20.99 66.01L20.99 71.45L16.76 71.45L16.76 74.47L20.99 74.47L20.99 78.71L17.37 78.71L16.76 81.73L20.99 81.73L21.6 83.54L23.41 83.54L23.41 87.17L25.83 86.56L25.83 83.54L29.45 83.54L29.45 87.17L32.47 86.56L32.47 83.54L36.71 83.54L36.71 84.75L39.73 84.75L40.33 86.56L46.37 86.56ZM34.89 11.02L34.89 14.04L37.91 14.04L37.91 11.02Z';

const CHECK_PATH =
  'M46.98 64.2L43.96 66.01L28.85 49.7L31.87 44.86L34.89 43.05L44.56 52.72L76.59 12.83L88.07 12.83Z';

const LEG_PATH = 'M57.86 58.76L86.86 92L66.32 92L63.9 89.58L48.19 70.85Z';

@Component({
  selector: 'kbr-logo',
  standalone: true,
  template: `
    @switch (variant()) {
      @case ('stacked') {
        <div class="inline-flex flex-col items-center gap-2 select-none">
          <svg
            [attr.width]="markPx()"
            [attr.height]="markPx()"
            viewBox="0 0 100 100"
            fill="none"
            aria-hidden="true"
          >
            <path fill="#FFFFFF" fill-rule="evenodd" clip-rule="evenodd" [attr.d]="snakePath" />
            <path fill="#10B981" [attr.d]="checkPath" />
            <path fill="#FFFFFF" [attr.d]="legPath" />
          </svg>
          <span class="font-sans font-extrabold tracking-tight text-white leading-none" [class]="wordmarkClass()">
            Kobra
          </span>
        </div>
      }
      @case ('horizontal') {
        <div class="inline-flex items-center gap-2.5 select-none">
          <svg
            [attr.width]="markPx()"
            [attr.height]="markPx()"
            viewBox="0 0 100 100"
            fill="none"
            aria-hidden="true"
          >
            <path fill="#FFFFFF" fill-rule="evenodd" clip-rule="evenodd" [attr.d]="snakePath" />
            <path fill="#10B981" [attr.d]="checkPath" />
            <path fill="#FFFFFF" [attr.d]="legPath" />
          </svg>
          <span class="font-sans font-extrabold tracking-tight text-white leading-none" [class]="wordmarkClass()">
            Kobra
          </span>
        </div>
      }
      @case ('mono') {
        <svg
          [attr.width]="markPx()"
          [attr.height]="markPx()"
          viewBox="0 0 100 100"
          fill="none"
          aria-label="Kobra"
        >
          <path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" [attr.d]="snakePath" />
          <path fill="currentColor" [attr.d]="checkPath" />
          <path fill="currentColor" [attr.d]="legPath" />
        </svg>
      }
      @default {
        <svg
          [attr.width]="markPx()"
          [attr.height]="markPx()"
          viewBox="0 0 100 100"
          fill="none"
          aria-label="Kobra"
        >
          <path fill="#FFFFFF" fill-rule="evenodd" clip-rule="evenodd" [attr.d]="snakePath" />
          <path fill="#10B981" [attr.d]="checkPath" />
          <path fill="#FFFFFF" [attr.d]="legPath" />
        </svg>
      }
    }
  `,
})
export class KobraLogoComponent {
  readonly variant = input<'mark' | 'horizontal' | 'stacked' | 'mono'>('horizontal');
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly snakePath = SNAKE_PATH;
  protected readonly checkPath = CHECK_PATH;
  protected readonly legPath = LEG_PATH;

  readonly markPx = computed(() => {
    switch (this.size()) {
      case 'sm':
        return this.variant() === 'stacked' ? 36 : 24;
      case 'lg':
        return this.variant() === 'stacked' ? 76 : 42;
      default:
        return this.variant() === 'stacked' ? 54 : 32;
    }
  });

  readonly wordmarkClass = computed(() => {
    switch (this.size()) {
      case 'sm':
        return 'text-sm';
      case 'lg':
        return 'text-2xl';
      default:
        return 'text-lg';
    }
  });
}
