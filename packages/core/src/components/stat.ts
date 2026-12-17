import { LitElement, css, html } from 'lit';
import { defineElement, type Size } from '../internal/ui.js';

/**
 * `<cm-stat>` — big number, small label, optional note.
 * A typographic component: put it inside `<cm-tile>` for a surface.
 */
export class CmStat extends LitElement {
  static properties = {
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    note: { type: String, reflect: true },
    size: { type: String, reflect: true },
    gradient: { type: Boolean, reflect: true },
  };

  declare value: string;
  declare label: string;
  declare note?: string;
  declare size: 'md' | 'lg' | 'xl';
  declare gradient: boolean;

  constructor() {
    super();
    this.value = '';
    this.label = '';
    this.size = 'md';
    this.gradient = false;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_size: clamp(2.25rem, 4vw, 3.5rem);
      display: block;
      color: inherit;
    }

    :host([size="lg"]) {
      --_size: clamp(3rem, 5vw, 4.75rem);
    }

    :host([size="xl"]) {
      --_size: clamp(3.5rem, 8.5vw, 8rem);
    }

    .stat {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .value {
      margin: 0;
      font-family: var(--cm-font-sans);
      font-size: var(--_size);
      font-weight: 750;
      font-stretch: 100%;
      line-height: 0.86;
      letter-spacing: -0.055em;
      font-variant-numeric: tabular-nums lining-nums;
      overflow-wrap: anywhere;
    }

    .label {
      margin-block-start: 0.75rem;
      font-family: var(--cm-font-sans);
      font-size: 0.71875rem;
      font-weight: 650;
      line-height: 1.3;
      letter-spacing: 0.065em;
      text-transform: uppercase;
    }

    @supports ((-webkit-background-clip: text) or (background-clip: text)) {
      :host([gradient]) .value {
        background-image: var(--cm-gradient, linear-gradient(90deg, currentColor, currentColor));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        -webkit-text-fill-color: transparent;
      }
    }

    .note {
      margin: var(--cm-space-3) 0 0;
      max-width: 36ch;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      font-weight: 450;
      line-height: 1.4;
    }
  `;

  override render() {
    return html`
      <div part="base" class="stat">
        <div part="value" class="value"><slot name="value">${this.value}</slot></div>
        <div part="label" class="label"><slot name="label">${this.label}</slot></div>
        ${this.note ? html`<p part="note" class="note">${this.note}</p>` : ''}
      </div>
    `;
  }
}

defineElement('cm-stat', CmStat);

declare global {
  interface HTMLElementTagNameMap {
    'cm-stat': CmStat;
  }
}
