import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, emit, icon, nextId } from '../internal/ui.js';

export type MenuVariant = 'outline' | 'solid' | 'accent';

interface MenuItem extends HTMLElement {
  dataset: DOMStringMap;
}

/**
 * `<cm-menu>` — a menu button with a hard-edged popover menu.
 *
 * Markup:
 *   <cm-menu label="Actions">
 *     <button type="button" data-value="edit">Edit</button>
 *     <button type="button" data-value="delete">Delete</button>
 *   </cm-menu>
 *
 * Slotted buttons/links become menuitems. Arrow keys, Home/End, typeahead,
 * Escape and outside clicks are handled by the component.
 */
export class CmMenu extends LitElement {
  static properties = {
    label: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    open: { type: Boolean, state: true },
  };

  declare label: string;
  declare variant: MenuVariant;
  declare disabled: boolean;
  declare open: boolean;

  private readonly panelId = nextId('cm-menu');
  private typeBuffer = '';
  private typeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.label = '';
    this.variant = 'solid';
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
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-inline-size: 224px;
      max-inline-size: min(320px, calc(100vw - 16px));
      max-block-size: min(420px, calc(100dvh - 16px));
      margin: 0;
      padding: 4px;
      border: var(--cm-menu-edge) solid var(--cm-tone-fg);
      border-radius: 0;
      overflow-y: auto;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    .panel[hidden] {
      display: none !important;
    }

    ::slotted(button),
    ::slotted(a) {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 10px;
      inline-size: 100%;
      min-block-size: 44px;
      margin: 0;
      padding: 0 12px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      font-weight: 600;
      line-height: 1.25;
      text-align: start;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
    }

    ::slotted(button:hover),
    ::slotted(a:hover),
    ::slotted(button:focus),
    ::slotted(a:focus) {
      background: var(--cm-tone-strong) !important;
      color: var(--cm-tone-strong-fg) !important;
      outline: none;
    }

    ::slotted(button:disabled),
    ::slotted(a[aria-disabled="true"]),
    ::slotted([aria-disabled="true"]) {
      opacity: 0.4;
      cursor: not-allowed;
    }

    ::slotted([role="separator"]) {
      flex: none;
      inline-size: 100%;
      block-size: 2px;
      margin: 2px 0;
      border: 0;
      background: var(--cm-tone-quiet);
    }

    ::slotted(svg) {
      flex: none;
      inline-size: 16px;
      block-size: 16px;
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
    if (this.typeTimer) clearTimeout(this.typeTimer);
    this.hidePanel();
  }

  protected override firstUpdated(): void {
    this.prepareItems();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('disabled') && this.disabled && this.open) {
      this.open = false;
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

  private get items(): MenuItem[] {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    return (slot?.assignedElements({ flatten: true }) ?? []) as MenuItem[];
  }

  private get enabledItems(): MenuItem[] {
    return this.items.filter((item) => {
      if (item.getAttribute('role') === 'separator' || item.hasAttribute('hidden')) return false;
      return !(item as HTMLButtonElement).disabled && item.getAttribute('aria-disabled') !== 'true';
    });
  }

  private prepareItems(): void {
    for (const item of this.items) {
      if (item.getAttribute('role') === 'separator') continue;
      if (item.matches('button, a')) {
        item.setAttribute('role', 'menuitem');
        item.tabIndex = -1;
      }
    }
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
    panel.style.minWidth = `${Math.max(224, rect.width)}px`;

    const panelRect = panel.getBoundingClientRect();
    const width = panelRect.width || 224;
    const height = panelRect.height || 200;

    let left = rect.left;
    if (left + width > window.innerWidth - margin) {
      left = rect.right - width;
    }
    left = clamp(left, margin, Math.max(margin, window.innerWidth - width - margin));

    let top = rect.bottom + 4;
    if (top + height > window.innerHeight - margin) {
      const above = rect.top - height - 4;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - height - margin);
    }

    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }

  private focusItem(index: number): void {
    const enabled = this.enabledItems;
    if (!enabled.length) return;
    const wrapped = ((index % enabled.length) + enabled.length) % enabled.length;
    enabled[wrapped]?.focus();
  }

  async show(focus: 'first' | 'last' = 'first'): Promise<void> {
    if (this.disabled || this.open) return;
    this.open = true;
    await this.updateComplete;
    const enabled = this.enabledItems;
    if (!enabled.length) {
      this.close(false);
      return;
    }
    this.focusItem(focus === 'last' ? enabled.length - 1 : 0);
  }

  close(refocusTrigger = false): void {
    if (!this.open) return;
    this.open = false;
    this.hidePanel();
    if (refocusTrigger) this.trigger?.focus();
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

  private onTriggerClick = (): void => {
    if (this.open) this.close(false);
    else void this.show('first');
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (this.open) this.focusItem(0);
      else void this.show('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (this.open) this.focusItem(-1);
      else void this.show('last');
    } else if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close(true);
    }
  };

  private onMenuKeydown = (event: KeyboardEvent): void => {
    const enabled = this.enabledItems;
    if (!enabled.length) return;
    const path = event.composedPath();
    const current = enabled.findIndex((item) => path.includes(item));

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close(true);
      return;
    }

    if (event.key === 'Tab') {
      this.close(false);
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      this.focusItem(current < 0 ? (delta === 1 ? 0 : -1) : current + delta);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      this.focusItem(event.key === 'Home' ? 0 : enabled.length - 1);
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.typeBuffer += event.key.toLowerCase();
      if (this.typeTimer) clearTimeout(this.typeTimer);
      this.typeTimer = setTimeout(() => {
        this.typeBuffer = '';
      }, 500);
      const start = current < 0 ? 0 : current + 1;
      for (let offset = 0; offset < enabled.length; offset += 1) {
        const item = enabled[(start + offset) % enabled.length]!;
        if ((item.textContent ?? '').trim().toLowerCase().startsWith(this.typeBuffer)) {
          event.preventDefault();
          item.focus();
          break;
        }
      }
    }
  };

  private onMenuClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const item = this.enabledItems.find((candidate) => path.includes(candidate));
    if (!item) return;
    const value = item.dataset.value ?? item.getAttribute('value') ?? (item.textContent ?? '').trim();
    emit(this, 'cm-menu-select', { value, item });
    this.close(true);
  };

  private onSlotChange = (): void => {
    this.prepareItems();
  };

  override render() {
    return html`
      <button
        part="trigger"
        class="trigger variant-${this.variant}"
        type="button"
        aria-haspopup="menu"
        aria-expanded=${String(this.open)}
        aria-controls=${this.panelId}
        ?disabled=${this.disabled}
        @click=${this.onTriggerClick}
        @keydown=${this.onTriggerKeydown}
      >
        <span class="trigger-label"><slot name="trigger">${this.label}</slot></span>
        <span class="chev" aria-hidden="true">${icon(this.open ? 'chevron-up' : 'chevron-down', 2.25)}</span>
      </button>
      <div
        part="panel"
        class="panel"
        id=${this.panelId}
        role="menu"
        aria-label=${ifDefined(this.label || undefined)}
        popover="manual"
        ?hidden=${!this.open}
        @keydown=${this.onMenuKeydown}
        @click=${this.onMenuClick}
      >
        <slot @slotchange=${this.onSlotChange}></slot>
      </div>
    `;
  }
}

defineElement('cm-menu', CmMenu);

declare global {
  interface HTMLElementTagNameMap {
    'cm-menu': CmMenu;
  }
}
