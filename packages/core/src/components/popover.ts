import { LitElement, css, html, type PropertyValues } from 'lit';
import { clamp, defineElement, emit, icon, nextId } from '../internal/ui.js';

export type PopoverVariant = 'solid' | 'outline' | 'accent';
export type PopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';

/**
 * `<cm-popover>` — a trigger button with a hard-edged, non-modal top-layer panel.
 *
 * Markup:
 *   <cm-popover label="Filters" variant="outline" placement="bottom-start">
 *     ...any panel content...
 *   </cm-popover>
 *
 * The panel opens in the browser top layer so it is never clipped by a tile or
 * dialog. Unlike cm-menu, the panel holds arbitrary content rather than menuitems.
 */
export class CmPopover extends LitElement {
  static properties = {
    label: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    placement: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    open: { state: true },
  };

  declare label: string;
  declare variant: PopoverVariant;
  declare placement: PopoverPlacement;
  declare disabled: boolean;
  declare open: boolean;

  private readonly panelId = nextId('cm-popover');

  constructor() {
    super();
    this.label = '';
    this.variant = 'solid';
    this.placement = 'bottom-start';
    this.disabled = false;
    this.open = false;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: inline-block;
      position: relative;
      max-width: 100%;
      vertical-align: middle;
      color: var(--cm-tone-fg);
    }

    .trigger {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-block-size: 44px;
      min-inline-size: 44px;
      margin: 0;
      padding-block: 0;
      padding-inline: 16px 12px;
      border: var(--cm-border) solid currentColor;
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      font-weight: 700;
      line-height: 1;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      cursor: pointer;
      appearance: none;
      white-space: nowrap;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
    }

    .trigger.variant-outline:hover,
    .trigger.variant-outline[aria-expanded="true"] {
      background: var(--cm-tone-fg);
      color: var(--cm-tone-bg);
    }

    .trigger.variant-solid {
      background: var(--cm-tone-strong);
      background-image: var(--cm-gradient, none);
      color: var(--cm-tone-strong-fg);
      border-color: var(--cm-tone-strong);
    }

    .trigger.variant-solid:hover,
    .trigger.variant-solid[aria-expanded="true"] {
      background-color: color-mix(in srgb, var(--cm-tone-strong), var(--cm-tone-fg) 14%);
    }

    .trigger.variant-accent {
      background: var(--cm-action);
      background-image: var(--cm-gradient, none);
      color: var(--cm-action-fg);
      border-color: var(--cm-action);
    }

    .trigger.variant-accent:hover,
    .trigger.variant-accent[aria-expanded="true"] {
      background-color: var(--cm-action-hover);
    }

    .trigger:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .trigger:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }

    .chev {
      display: inline-grid;
      place-items: center;
      flex: none;
      font-size: 15px;
    }

    .panel {
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      z-index: 900;
      min-inline-size: min(260px, calc(100vw - 16px));
      max-inline-size: min(360px, calc(100vw - 16px));
      max-block-size: min(480px, calc(100dvh - 16px));
      margin: 0;
      padding: 16px;
      border: var(--cm-popover-edge) solid var(--cm-tone-fg);
      border-radius: 0;
      overflow: auto;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      line-height: 1.45;
      accent-color: var(--cm-action);
    }

    .panel[hidden] {
      display: none !important;
    }

    .panel:focus {
      outline: none;
    }

    .panel:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
      document.addEventListener('focusin', this.onDocumentFocusIn, true);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onViewportChange);
      window.addEventListener('scroll', this.onViewportChange, true);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
      document.removeEventListener('focusin', this.onDocumentFocusIn, true);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onViewportChange);
      window.removeEventListener('scroll', this.onViewportChange, true);
    }
    this.hidePanel();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('disabled') && this.disabled && this.open) {
      this.open = false;
      this.hidePanel();
    }
    if (changed.has('open')) {
      if (this.open) this.showPanel();
      else this.hidePanel();
    }
  }

  private get trigger(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]') ?? null;
  }

  private get panel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="panel"]') ?? null;
  }

  private isPopoverOpen(panel: HTMLElement): boolean {
    return typeof panel.showPopover === 'function' && panel.matches(':popover-open');
  }

  private showPanel(): void {
    const panel = this.panel;
    if (!panel) return;
    panel.hidden = false;
    if (typeof panel.showPopover === 'function' && !this.isPopoverOpen(panel)) {
      try {
        panel.showPopover();
      } catch {
        /* Fall back to a fixed-position panel if the popover cannot open. */
      }
    }
    this.position();
  }

  private hidePanel(): void {
    const panel = this.panel;
    if (!panel) return;
    if (this.isPopoverOpen(panel)) {
      try {
        panel.hidePopover();
      } catch {
        /* noop */
      }
    }
    panel.hidden = true;
  }

  private position(): void {
    const panel = this.panel;
    const trigger = this.trigger;
    if (!panel || !trigger || panel.hidden) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 8;
    const panelRect = panel.getBoundingClientRect();
    const width = panelRect.width || 260;
    const height = panelRect.height || 160;
    const alignEnd = this.placement.endsWith('end');

    let left = alignEnd ? rect.right - width : rect.left;
    left = clamp(left, margin, Math.max(margin, window.innerWidth - width - margin));

    let top = rect.bottom + 4;
    if (top + height > window.innerHeight - margin) {
      const above = rect.top - height - 4;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - height - margin);
    }

    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }

  private onViewportChange = (): void => {
    if (this.open) this.position();
  };

  private onDocumentPointerDown = (event: Event): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) this.close(false);
  };

  private onDocumentFocusIn = (event: Event): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) this.close(false);
  };

  private focusPanel(): void {
    const panel = this.panel;
    if (!panel) return;
    const focusable = this.querySelector<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    );
    (focusable ?? panel).focus();
  }

  async show(focusFirst = true): Promise<void> {
    if (this.disabled || this.open) return;
    this.open = true;
    emit(this, 'cm-popover-toggle', { open: true });
    await this.updateComplete;
    this.position();
    if (focusFirst) this.focusPanel();
  }

  close(refocusTrigger = false): void {
    if (!this.open) return;
    this.open = false;
    this.hidePanel();
    emit(this, 'cm-popover-toggle', { open: false });
    if (refocusTrigger) this.trigger?.focus();
  }

  toggle(): void {
    if (this.disabled) return;
    if (this.open) this.close(false);
    else void this.show(true);
  }

  private onTriggerClick = (): void => {
    this.toggle();
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      void this.show(true);
    } else if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close(true);
    }
  };

  private onPanelKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close(true);
    }
  };

  override render() {
    return html`
      <button
        part="trigger"
        class="trigger variant-${this.variant}"
        type="button"
        aria-haspopup="dialog"
        aria-expanded=${String(this.open)}
        aria-controls=${this.panelId}
        ?disabled=${this.disabled}
        @click=${this.onTriggerClick}
        @keydown=${this.onTriggerKeydown}
      >
        <span>${this.label}</span>
        <span class="chev" aria-hidden="true">${icon(this.open ? 'chevron-up' : 'chevron-down', 2.25)}</span>
      </button>
      <div
        part="panel"
        class="panel"
        id=${this.panelId}
        role="dialog"
        aria-label=${this.label || 'Popover'}
        tabindex="-1"
        popover="manual"
        ?hidden=${!this.open}
        @keydown=${this.onPanelKeydown}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement('cm-popover', CmPopover);

declare global {
  interface HTMLElementTagNameMap {
    'cm-popover': CmPopover;
  }
}
