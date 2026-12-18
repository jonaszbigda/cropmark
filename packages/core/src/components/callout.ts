import { LitElement, css, html } from 'lit';
import { defineElement, icon, type Tone } from '../internal/ui.js';
import { ICON_PATHS, type IconName } from '../icons.js';

export type CalloutTone = Extract<Tone, 'ink' | 'paper' | 'grass' | 'cobalt' | 'sky' | 'sun' | 'clay' | 'plum' | 'custom'>;
export type CalloutVariant = 'quiet' | 'solid';

const STATUS_ICONS: Record<CalloutTone, IconName> = {
  ink: 'info',
  paper: 'info',
  grass: 'check',
  cobalt: 'info',
  sky: 'info',
  sun: 'warning',
  clay: 'alert',
  plum: 'info',
  custom: 'info',
};

/**
 * `<cm-callout>` — an inline flat notice block.
 *
 * Markup:
 *   <cm-callout tone="grass" heading="Saved">
 *     The line-up change is live on the programme.
 *   </cm-callout>
 */
export class CmCallout extends LitElement {
  static properties = {
    heading: { type: String, reflect: true },
    tone: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    dismissible: { type: Boolean, reflect: true },
  };

  declare heading?: string;
  declare tone: CalloutTone | '';
  declare variant: CalloutVariant;
  declare icon?: string;
  declare dismissible: boolean;

  constructor() {
    super();
    this.tone = '';
    this.variant = 'quiet';
    this.dismissible = false;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .callout {
      --_ink: var(--cm-tone-fg);
      --_surface: var(--cm-tone-bg);
      box-sizing: border-box;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding-block: 14px 15px;
      padding-inline: 16px 14px;
      border-inline-start: var(--cm-callout-edge) solid var(--cm-callout-edge-color, var(--cm-tone-strong));
      border-radius: 0;
      color: var(--_ink);
      font-family: var(--cm-font-sans);
    }

    .variant-quiet {
      --_ink: var(--cm-tone-quiet-fg);
      --_surface: var(--cm-tone-quiet);
      background: var(--_surface);
    }

    .variant-solid {
      background: var(--cm-gradient, none) var(--cm-tone-bg);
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

    .body {
      font-size: 0.9rem;
      line-height: 1.5;
    }

    .heading + .body {
      margin-block-start: 4px;
    }

    .body ::slotted(p) {
      margin: 0;
    }

    .body ::slotted(p + p) {
      margin-block-start: 8px;
    }

    .body ::slotted(strong) {
      font-weight: 700;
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
      background: var(--_ink);
      color: var(--_surface);
    }

    .close:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }
  `;

  dismiss(): void {
    this.dispatchEvent(
      new CustomEvent('cm-callout-dismiss', { bubbles: true, composed: true, detail: { callout: this } }),
    );
    this.remove();
  }

  private statusIcon(): IconName {
    if (this.icon && this.icon in ICON_PATHS) return this.icon as IconName;
    if (this.tone && this.tone in STATUS_ICONS) return STATUS_ICONS[this.tone as CalloutTone];
    return 'info';
  }

  private get liveRole(): 'alert' | 'status' {
    return this.tone === 'clay' || this.tone === 'sun' ? 'alert' : 'status';
  }

  override render() {
    return html`
      <div part="base" class="callout variant-${this.variant}" role=${this.liveRole}>
        <span part="icon" class="status" aria-hidden="true">${icon(this.statusIcon(), 2.25)}</span>
        <div part="content" class="copy">
          ${this.heading ? html`<p part="heading" class="heading">${this.heading}</p>` : ''}
          <div part="body" class="body"><slot></slot></div>
        </div>
        ${this.dismissible
          ? html`<button part="close" class="close" type="button" aria-label="Dismiss notice" @click=${this.dismiss}>
              ${icon('x', 2.4)}
            </button>`
          : ''}
      </div>
    `;
  }
}

defineElement('cm-callout', CmCallout);

declare global {
  interface HTMLElementTagNameMap {
    'cm-callout': CmCallout;
  }
}
