import { LitElement, css, html } from 'lit';
import { defineElement, emit, icon } from '../internal/ui.js';

/**
 * `<cm-dialog>` — a square modal built on the native <dialog> element,
 * so focus trapping, Esc handling and the top layer come from the browser.
 *
 * Open with the `open` attribute/property or `dialog.show()`.
 * Content goes in the default slot; actions go in `slot="footer"`.
 */
export class CmDialog extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String, reflect: true },
    eyebrow: { type: String, reflect: true },
    size: { type: String, reflect: true },
  };

  declare open: boolean;
  declare heading: string;
  declare eyebrow?: string;
  declare size: 'sm' | 'md' | 'lg';

  private previousOverflow: string | null = null;
  private nativeOpen = false;

  constructor() {
    super();
    this.open = false;
    this.heading = '';
    this.size = 'md';
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_w: 580px;
      display: contents;
      color: var(--cm-tone-fg);
    }

    :host([size="sm"]) {
      --_w: 420px;
    }

    :host([size="lg"]) {
      --_w: 800px;
    }

    .dialog {
      box-sizing: border-box;
      position: fixed;
      inset: 0;
      inline-size: min(var(--_w), calc(100vw - 16px));
      max-inline-size: none;
      max-block-size: calc(100dvh - 16px);
      margin: auto;
      padding: 0;
      border: 0;
      border-radius: 0;
      overflow: auto;
      overscroll-behavior: contain;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    .dialog::backdrop {
      background: color-mix(in srgb, var(--cm-ink) 78%, transparent);
    }

    .dialog[open] {
      animation: cm-dialog-in var(--cm-dur) var(--cm-ease);
    }

    @keyframes cm-dialog-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .panel {
      border-block-start: var(--cm-dialog-edge) solid var(--cm-tone-fg);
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
      max-width: 18ch;
      font-family: var(--cm-font-sans);
      font-size: clamp(1.55rem, 4vw, 2.25rem);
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
    emit(this, 'cm-dialog-open', {});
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
    if (shouldEmit) emit(this, 'cm-dialog-close', { returnValue: this.dialog?.returnValue ?? '' });
  };

  private onBackdropClick = (event: MouseEvent): void => {
    if (event.target === this.dialog) this.close();
  };

  override render() {
    return html`
      <dialog
        part="dialog"
        class="dialog"
        aria-label=${this.heading || 'Dialog'}
        @close=${this.onNativeClose}
        @click=${this.onBackdropClick}
      >
        <div part="panel" class="panel">
          <header class="head">
            <div>
              ${this.eyebrow ? html`<p class="eyebrow">${this.eyebrow}</p>` : ''}
              <h2 part="title" class="title">${this.heading}</h2>
            </div>
            <button part="close" class="close" type="button" aria-label="Close dialog" @click=${this.onCloseClick}>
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

defineElement('cm-dialog', CmDialog);

declare global {
  interface HTMLElementTagNameMap {
    'cm-dialog': CmDialog;
  }
}
