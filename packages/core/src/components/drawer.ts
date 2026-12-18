import { LitElement, css, html } from 'lit';
import { defineElement, emit, icon } from '../internal/ui.js';

export type DrawerSide = 'right' | 'left' | 'top' | 'bottom';
export type DrawerSize = 'sm' | 'md' | 'lg';

/**
 * `<cm-drawer>` — an edge-anchored modal panel built on the native <dialog>.
 *
 * Markup:
 *   <cm-drawer id="filters" heading="Filter the line-up" side="right" size="md">
 *     ...content...
 *     <div slot="footer">...</div>
 *   </cm-drawer>
 *
 * The browser supplies focus trapping, Escape handling and the top layer.
 */
export class CmDrawer extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String, reflect: true },
    eyebrow: { type: String, reflect: true },
    side: { type: String, reflect: true },
    size: { type: String, reflect: true },
  };

  declare open: boolean;
  declare heading: string;
  declare eyebrow?: string;
  declare side: DrawerSide;
  declare size: DrawerSize;

  private previousOverflow: string | null = null;
  private nativeOpen = false;

  constructor() {
    super();
    this.open = false;
    this.heading = '';
    this.side = 'right';
    this.size = 'md';
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_w: 420px;
      --_h: 320px;
      display: contents;
      color: var(--cm-tone-fg);
    }

    :host([size="sm"]) {
      --_w: 320px;
      --_h: 220px;
    }

    :host([size="lg"]) {
      --_w: 560px;
      --_h: 480px;
    }

    .dialog {
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      z-index: 950;
      inline-size: min(var(--_w), calc(100vw - 32px));
      block-size: 100dvh;
      max-inline-size: none;
      max-block-size: none;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      overflow: hidden;
      background: transparent;
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    :host([side="right"]) .dialog {
      inset-block-start: 0;
      inset-inline-end: 0;
      inset-block-end: 0;
      inset-inline-start: auto;
    }

    :host([side="left"]) .dialog {
      inset-block-start: 0;
      inset-inline-start: 0;
      inset-block-end: 0;
      inset-inline-end: auto;
    }

    :host([side="top"]) .dialog,
    :host([side="bottom"]) .dialog {
      inline-size: 100vw;
      block-size: min(var(--_h), calc(100dvh - 32px));
      max-inline-size: 100vw;
    }

    :host([side="top"]) .dialog {
      inset-block-start: 0;
      inset-inline: 0;
      inset-block-end: auto;
    }

    :host([side="bottom"]) .dialog {
      inset-block-end: 0;
      inset-inline: 0;
      inset-block-start: auto;
    }

    .dialog::backdrop {
      background: color-mix(in srgb, var(--cm-ink) 78%, transparent);
    }

    .dialog[open] {
      animation: cm-drawer-in-x var(--cm-dur) var(--cm-ease);
    }

    :host([side="left"]) .dialog[open] {
      --_from: -16px;
      animation-name: cm-drawer-in-x;
    }

    :host([side="top"]) .dialog[open] {
      --_from: -16px;
      animation-name: cm-drawer-in-y;
    }

    :host([side="bottom"]) .dialog[open] {
      --_from: 16px;
      animation-name: cm-drawer-in-y;
    }

    :host([side="right"]) .dialog[open] {
      --_from: 16px;
      animation-name: cm-drawer-in-x;
    }

    :host([side="right"]) .dialog[open]:dir(rtl) {
      --_from: -16px;
    }

    :host([side="left"]) .dialog[open]:dir(rtl) {
      --_from: 16px;
    }

    @keyframes cm-drawer-in-x {
      from {
        opacity: 0;
        transform: translateX(var(--_from, 16px));
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @keyframes cm-drawer-in-y {
      from {
        opacity: 0;
        transform: translateY(var(--_from, 16px));
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .panel {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      inline-size: 100%;
      block-size: 100%;
      min-block-size: 0;
      overflow: hidden;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
    }

    :host([side="right"]) .panel,
    :host([side="left"]) .panel {
      border-block: 0;
      border-inline: 0;
    }

    :host([side="right"]) .panel {
      border-inline-start: var(--cm-drawer-edge) solid var(--cm-tone-fg);
    }

    :host([side="left"]) .panel {
      border-inline-end: var(--cm-drawer-edge) solid var(--cm-tone-fg);
    }

    :host([side="top"]) .panel {
      border-block-end: var(--cm-drawer-edge) solid var(--cm-tone-fg);
    }

    :host([side="bottom"]) .panel {
      border-block-start: var(--cm-drawer-edge) solid var(--cm-tone-fg);
    }

    .head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--cm-space-4);
      padding-block: 20px 10px;
      padding-inline: 24px 20px;
    }

    .eyebrow {
      margin: 0 0 8px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.71875rem;
      font-weight: 650;
      line-height: 1.3;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .title {
      margin: 0;
      max-width: 20ch;
      font-family: var(--cm-font-sans);
      font-size: clamp(1.5rem, 4vw, 2.1rem);
      font-weight: 750;
      line-height: 0.98;
      letter-spacing: -0.035em;
      text-wrap: balance;
    }

    .close {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 44px;
      block-size: 44px;
      margin: 0;
      padding: 0;
      border: var(--cm-border) solid currentColor;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 18px;
      cursor: pointer;
      appearance: none;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
      -webkit-tap-highlight-color: transparent;
    }

    .close:hover {
      background: var(--cm-tone-fg);
      color: var(--cm-tone-bg);
    }

    .close:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .body {
      flex: 1 1 auto;
      min-block-size: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding-block: 2px 16px;
      padding-inline: 24px;
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      line-height: 1.55;
    }

    .body ::slotted(p) {
      margin: 0 0 0.85em;
    }

    .body ::slotted(p:last-child) {
      margin-block-end: 0;
    }

    .footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--cm-gutter);
      padding-block: 4px 24px;
      padding-inline: 24px;
    }

    .footer:empty {
      display: none;
    }

    @media (max-width: 520px) {
      .head {
        padding-block: 16px 8px;
        padding-inline: 16px 14px;
      }

      .body {
        padding-block: 2px 14px;
        padding-inline: 16px;
      }

      .footer {
        padding-block: 4px 16px;
        padding-inline: 16px;
      }

      .footer ::slotted(*) {
        flex: 1 1 auto;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .dialog[open] {
        animation: none;
      }
    }
  `;

  private get dialog(): HTMLDialogElement | null {
    return this.shadowRoot?.querySelector('dialog') ?? null;
  }

  protected override updated(): void {
    const dialog = this.dialog;
    if (!dialog) return;

    if (this.open && !dialog.open) {
      this.openNative(dialog);
    } else if (!this.open && dialog.open) {
      dialog.close();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    const dialog = this.dialog;
    if (dialog?.open) dialog.close();
    this.nativeOpen = false;
    this.restoreScroll();
  }

  private openNative(dialog: HTMLDialogElement): void {
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute('open', '');
    }
    if (this.previousOverflow === null) {
      this.previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    this.nativeOpen = true;
    emit(this, 'cm-drawer-open', {});
  }

  private restoreScroll(): void {
    if (this.previousOverflow !== null) {
      document.documentElement.style.overflow = this.previousOverflow;
      this.previousOverflow = null;
    }
  }

  async show(): Promise<void> {
    this.open = true;
    await this.updateComplete;
  }

  close(returnValue = ''): void {
    const dialog = this.dialog;
    if (dialog?.open) {
      dialog.close(returnValue);
    }
    this.open = false;
  }

  private onCloseClick = (): void => {
    this.close();
  };

  private onNativeClose = (): void => {
    this.restoreScroll();
    if (this.dialog?.open) return;
    const shouldEmit = this.nativeOpen;
    this.nativeOpen = false;
    this.open = false;
    if (shouldEmit) emit(this, 'cm-drawer-close', { returnValue: this.dialog?.returnValue ?? '' });
  };

  private onBackdropClick = (event: MouseEvent): void => {
    if (event.target === this.dialog) this.close();
  };

  override render() {
    return html`
      <dialog
        part="dialog"
        class="dialog"
        aria-label=${this.heading || 'Drawer'}
        @close=${this.onNativeClose}
        @click=${this.onBackdropClick}
      >
        <div part="panel" class="panel">
          <header class="head">
            <div>
              ${this.eyebrow ? html`<p class="eyebrow">${this.eyebrow}</p>` : ''}
              <h2 part="title" class="title">${this.heading}</h2>
            </div>
            <button part="close" class="close" type="button" aria-label="Close drawer" @click=${this.onCloseClick}>
              ${icon('x', 2.25)}
            </button>
          </header>
          <div part="body" class="body"><slot></slot></div>
          <footer part="footer" class="footer"><slot name="footer"></slot></footer>
        </div>
      </dialog>
    `;
  }
}

defineElement('cm-drawer', CmDrawer);

declare global {
  interface HTMLElementTagNameMap {
    'cm-drawer': CmDrawer;
  }
}
