import { LitElement, css, html } from 'lit';
import { defineElement, icon, type Tone } from '../internal/ui.js';
import type { IconName } from '../icons.js';

export type ToastTone = Extract<Tone, 'ink' | 'paper' | 'grass' | 'cobalt' | 'sun' | 'clay' | 'plum' | 'custom'>;

export interface ToastOptions {
  heading?: string;
  /** Alias for heading, for convenience. */
  title?: string;
  message?: string;
  tone?: ToastTone;
  /** Milliseconds before auto-dismiss. 0 keeps the toast until dismissed. */
  duration?: number;
  icon?: IconName;
}

const STATUS_ICONS: Record<ToastTone, IconName> = {
  ink: 'info',
  paper: 'info',
  grass: 'check',
  cobalt: 'info',
  sun: 'warning',
  clay: 'alert',
  plum: 'info',
  custom: 'info',
};

/**
 * `<cm-toast>` — one flat notification tile.
 * Prefer the `toast()` helper, which creates a `<cm-toaster>` if needed.
 */
export class CmToast extends LitElement {
  static properties = {
    heading: { type: String, reflect: true },
    message: { type: String, reflect: true },
    tone: { type: String, reflect: true },
    duration: { type: Number, reflect: true },
    icon: { type: String, reflect: true },
  };

  declare heading: string;
  declare message: string;
  declare tone: ToastTone;
  declare duration: number;
  declare icon?: IconName;

  private timer: ReturnType<typeof setTimeout> | undefined;
  private startedAt = 0;
  private remaining = 0;
  private started = false;
  private closed = false;
  private hovered = false;
  private focusWithin = false;

  constructor() {
    super();
    this.heading = '';
    this.message = '';
    this.tone = 'ink';
    this.duration = 5000;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: block;
      inline-size: 100%;
      color: var(--cm-tone-fg);
      pointer-events: auto;
      -webkit-tap-highlight-color: transparent;
    }

    .toast {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      overflow: hidden;
      padding-block: 14px 16px;
      padding-inline: 14px 12px;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      border: var(--cm-edge) solid var(--cm-edge-color);
      animation: cm-toast-in var(--cm-dur) var(--cm-ease);
    }

    @keyframes cm-toast-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .status {
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 28px;
      block-size: 28px;
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-size: 16px;
    }

    .copy {
      flex: 1 1 auto;
      min-width: 0;
      padding-block-start: 1px;
    }

    .heading {
      margin: 0;
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 680;
      line-height: 1.25;
      letter-spacing: -0.01em;
    }

    .message {
      margin: 3px 0 0;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      line-height: 1.4;
    }

    .close {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 30px;
      block-size: 30px;
      margin-block-start: -2px;
      margin-inline-end: -2px;
      padding: 0;
      border: var(--cm-border) solid currentColor;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 14px;
      cursor: pointer;
      appearance: none;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
    }

    .close:hover {
      background: var(--cm-tone-fg);
      color: var(--cm-tone-bg);
    }

    .close:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .timer {
      position: absolute;
      inset-inline: 0;
      inset-block-end: 0;
      block-size: 4px;
      background: var(--cm-tone-fg);
      transform-origin: left center;
      animation: cm-toast-timer var(--_duration, 5000ms) linear forwards;
    }

    :host([data-paused]) .timer {
      animation-play-state: paused;
    }

    @keyframes cm-toast-timer {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .toast {
        animation: none;
      }

      .timer {
        animation: none;
        transform: scaleX(1);
      }
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerenter', this.onPointerEnter);
    this.addEventListener('pointerleave', this.onPointerLeave);
    this.addEventListener('focusin', this.onFocusIn);
    this.addEventListener('focusout', this.onFocusOut);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pointerenter', this.onPointerEnter);
    this.removeEventListener('pointerleave', this.onPointerLeave);
    this.removeEventListener('focusin', this.onFocusIn);
    this.removeEventListener('focusout', this.onFocusOut);
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
  }

  protected override firstUpdated(): void {
    if (this.started) return;
    this.started = true;
    this.remaining = Math.max(0, Number(this.duration) || 0);
    if (this.remaining > 0) this.startTimer();
  }

  private startTimer(): void {
    if (this.closed || this.remaining <= 0 || this.hovered || this.focusWithin) return;
    this.startedAt = Date.now();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.remaining = 0;
      this.dismiss();
    }, this.remaining);
  }

  private syncPaused(): void {
    const shouldPause = this.hovered || this.focusWithin;

    if (shouldPause) {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = undefined;
        this.remaining = Math.max(0, this.remaining - (Date.now() - this.startedAt));
      }
      if (!this.closed && this.remaining > 0) this.setAttribute('data-paused', '');
      return;
    }

    this.removeAttribute('data-paused');
    if (!this.closed && !this.timer && this.remaining > 0) this.startTimer();
  }

  private onPointerEnter = (): void => {
    this.hovered = true;
    this.syncPaused();
  };

  private onPointerLeave = (): void => {
    this.hovered = false;
    this.syncPaused();
  };

  private onFocusIn = (): void => {
    this.focusWithin = true;
    this.syncPaused();
  };

  private onFocusOut = (): void => {
    setTimeout(() => {
      this.focusWithin = this.matches(':focus-within');
      this.syncPaused();
    }, 0);
  };

  dismiss(): void {
    if (this.closed) return;
    this.closed = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.dispatchEvent(new CustomEvent('cm-toast-dismiss', { bubbles: true, composed: true, detail: { toast: this } }));
    this.remove();
  }

  private get liveRole(): 'alert' | 'status' {
    return this.tone === 'clay' || this.tone === 'sun' ? 'alert' : 'status';
  }

  override render() {
    const statusIcon = this.icon ?? STATUS_ICONS[this.tone] ?? 'info';
    const duration = Math.max(0, Number(this.duration) || 0);

    return html`
      <div part="base" class="toast" role=${this.liveRole}>
        <span class="status" part="status" aria-hidden="true">${icon(statusIcon, 2.25)}</span>
        <div class="copy">
          ${this.heading ? html`<p part="heading" class="heading">${this.heading}</p>` : ''}
          ${this.message ? html`<p part="message" class="message">${this.message}</p>` : ''}
          <slot></slot>
        </div>
        <button part="close" class="close" type="button" aria-label="Dismiss notification" @click=${this.dismiss}>
          ${icon('x', 2.4)}
        </button>
        ${duration > 0
          ? html`<div
              class="timer"
              aria-hidden="true"
              style="--_duration: ${duration}ms"
            ></div>`
          : ''}
      </div>
    `;
  }
}

/**
 * `<cm-toaster>` — fixed bottom-left stack that holds toast tiles.
 * `toast()` creates one automatically if none exists.
 */
export class CmToaster extends LitElement {
  static styles = css`
    :host {
      position: fixed;
      inset-block-end: 12px;
      inset-inline-start: 12px;
      z-index: 1100;
      display: block;
      inline-size: min(420px, calc(100vw - 24px));
      pointer-events: none;
    }

    .stack {
      display: flex;
      flex-direction: column-reverse;
      gap: var(--cm-gutter);
    }

    .stack slot {
      display: contents;
    }

    ::slotted(cm-toast) {
      pointer-events: auto;
    }

    @media (max-width: 520px) {
      :host {
        inset-block-end: 8px;
        inset-inline-start: 8px;
        inline-size: calc(100vw - 16px);
      }
    }
  `;

  override render() {
    return html`
      <div part="base" class="stack" role="region" aria-label="Notifications">
        <slot></slot>
      </div>
    `;
  }
}

defineElement('cm-toast', CmToast);
defineElement('cm-toaster', CmToaster);

declare global {
  interface HTMLElementTagNameMap {
    'cm-toast': CmToast;
    'cm-toaster': CmToaster;
  }
}

function getToaster(): CmToaster {
  const existing = document.querySelector<CmToaster>('cm-toaster');
  if (existing) return existing;
  const toaster = document.createElement('cm-toaster');
  document.body.append(toaster);
  return toaster;
}

/**
 * Show a notification toast.
 *
 *   toast({ heading: 'Report logged', message: 'Saved to the log.', tone: 'grass' });
 */
export function toast(options: ToastOptions | string): { element: CmToast; dismiss: () => void } {
  const opts = typeof options === 'string' ? { heading: options } : options;
  const element = document.createElement('cm-toast');
  const heading = opts.heading ?? opts.title ?? '';
  if (heading) element.setAttribute('heading', heading);
  if (opts.message) element.setAttribute('message', opts.message);
  if (opts.icon) element.setAttribute('icon', opts.icon);
  const tone = opts.tone ?? 'ink';
  element.setAttribute('tone', tone);
  element.duration = opts.duration ?? 5000;
  getToaster().append(element);
  return {
    element,
    dismiss: () => element.dismiss(),
  };
}
