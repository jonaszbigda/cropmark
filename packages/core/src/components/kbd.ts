import { LitElement, css, html } from 'lit';
import { defineElement } from '../internal/ui.js';

export type KbdVariant = 'quiet' | 'outline';

/**
 * `<cm-kbd>` — a flat keyboard key hint.
 *
 * Markup:
 *   <cm-kbd>Ctrl</cm-kbd> + <cm-kbd>K</cm-kbd>
 *   <cm-kbd variant="outline">Esc</cm-kbd>
 *
 * Uses Archivo rather than the code face; compose several elements for chords.
 */
export class CmKbd extends LitElement {
  static properties = {
    variant: { type: String, reflect: true },
  };

  declare variant: KbdVariant;

  constructor() {
    super();
    this.variant = 'quiet';
  }

  static styles = css`
    :host {
      display: inline-block;
      vertical-align: middle;
      color: var(--cm-tone-fg);
    }

    .base {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      min-inline-size: 24px;
      min-block-size: 24px;
      margin: 0;
      padding: 4px 7px;
      border: var(--cm-border) solid transparent;
      border-radius: 0;
      background: var(--cm-gradient, none) var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.75rem;
      font-style: normal;
      font-weight: 650;
      line-height: 1;
      letter-spacing: 0.04em;
      text-align: center;
      white-space: nowrap;
    }

    .base.variant-outline {
      border-color: currentColor;
      background: transparent;
      color: var(--cm-tone-fg);
    }
  `;

  override render() {
    return html`<kbd part="base" class="base variant-${this.variant}"><slot></slot></kbd>`;
  }
}

defineElement('cm-kbd', CmKbd);

declare global {
  interface HTMLElementTagNameMap {
    'cm-kbd': CmKbd;
  }
}
