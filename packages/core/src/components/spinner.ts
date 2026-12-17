import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, type Size } from '../internal/ui.js';

/**
 * `<cm-spinner>` — a compact square loading indicator.
 *
 * Markup:
 *   <cm-spinner></cm-spinner>
 *   <cm-spinner size="sm"></cm-spinner>
 *   <cm-spinner label="Saving changes"></cm-spinner>
 *
 * Without a label it is hidden from assistive tech. With a label it becomes a
 * role="status" live status block announcing the loading text.
 */
export class CmSpinner extends LitElement {
  static properties = {
    size: { type: String, reflect: true },
    label: { type: String, reflect: true },
  };

  declare size: Size;
  declare label?: string;

  constructor() {
    super();
    this.size = 'md';
  }

  static styles = css`
    :host {
      --_size: 24px;
      display: inline-flex;
      vertical-align: middle;
      flex: none;
      color: var(--cm-tone-fg);
    }

    :host([size="sm"]) {
      --_size: 16px;
    }

    :host([size="lg"]) {
      --_size: 36px;
    }

    .spinner {
      --_cell: calc(var(--cm-spinner-size, var(--_size)) / 2);
      display: grid;
      grid-template-columns: repeat(2, var(--_cell));
      grid-template-rows: repeat(2, var(--_cell));
      gap: calc(var(--cm-spinner-size, var(--_size)) * 0.12);
      inline-size: fit-content;
      block-size: fit-content;
    }

    .cell {
      display: block;
      background: currentColor;
      opacity: 0.28;
      animation: cm-spinner-step 800ms steps(1) infinite;
      animation-delay: calc(var(--_i, 0) * 200ms);
    }

    .cell:nth-child(1) {
      --_i: 0;
    }

    .cell:nth-child(2) {
      --_i: 1;
    }

    .cell:nth-child(3) {
      --_i: 2;
    }

    .cell:nth-child(4) {
      --_i: 3;
    }

    @keyframes cm-spinner-step {
      0%,
      25% {
        opacity: 1;
      }
      25.01%,
      100% {
        opacity: 0.28;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .cell {
        animation: none;
      }

      .cell:nth-child(1),
      .cell:nth-child(4) {
        opacity: 0.8;
      }
    }
  `;

  override render() {
    const label = this.label?.trim();
    return html`
      <span
        part="base"
        class="spinner"
        role=${label ? 'status' : 'presentation'}
        aria-label=${ifDefined(label || undefined)}
        aria-busy=${ifDefined(label ? 'true' : undefined)}
        aria-hidden=${ifDefined(label ? undefined : 'true')}
      >
        <span part="cell" class="cell" aria-hidden="true"></span>
        <span part="cell" class="cell" aria-hidden="true"></span>
        <span part="cell" class="cell" aria-hidden="true"></span>
        <span part="cell" class="cell" aria-hidden="true"></span>
      </span>
    `;
  }
}

defineElement('cm-spinner', CmSpinner);

declare global {
  interface HTMLElementTagNameMap {
    'cm-spinner': CmSpinner;
  }
}
