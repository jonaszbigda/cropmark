import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

export type DividerOrientation = 'horizontal' | 'vertical';

/**
 * `<cm-divider>` — a flat rule between blocks, with an optional editorial label.
 *
 * Markup:
 *   <cm-divider></cm-divider>
 *   <cm-divider label="OR"></cm-divider>
 *   <cm-divider orientation="vertical"></cm-divider>
 *
 * The line uses currentColor and --cm-divider-edge (default 2px).
 */
export class CmDivider extends LitElement {
  static properties = {
    orientation: { type: String, reflect: true },
    label: { type: String, reflect: true },
  };

  declare orientation: DividerOrientation;
  declare label?: string;

  constructor() {
    super();
    this.orientation = 'horizontal';
  }

  static styles = css`
    :host {
      display: block;
      inline-size: 100%;
      color: var(--cm-tone-fg);
    }

    :host([orientation="vertical"]) {
      display: inline-flex;
      inline-size: auto;
      align-self: stretch;
      min-block-size: 2rem;
    }

    .base {
      display: flex;
      align-items: center;
      gap: 12px;
      inline-size: 100%;
    }

    :host([orientation="vertical"]) .base {
      flex-direction: column;
      inline-size: auto;
      block-size: 100%;
      min-block-size: 2rem;
      gap: 8px;
    }

    .line {
      flex: 1 1 auto;
    }

    .base:not(.is-vertical) .line {
      border-block-start: var(--cm-divider-edge) solid currentColor;
    }

    .base.is-vertical .line {
      border-inline-start: var(--cm-divider-edge) solid currentColor;
      inline-size: 0;
    }

    .label {
      flex: none;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.625rem;
      font-weight: 650;
      line-height: 1.2;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .base.is-vertical .label {
      writing-mode: vertical-rl;
      text-orientation: mixed;
      padding-block: 2px;
      letter-spacing: 0.08em;
    }
  `;

  override render() {
    const vertical = this.orientation === 'vertical';
    const label = this.label?.trim();
    return html`
      <div
        part="base"
        class="base ${vertical ? 'is-vertical' : ''}"
        role="separator"
        aria-orientation=${vertical ? 'vertical' : 'horizontal'}
        aria-label=${ifDefined(label || undefined)}
      >
        <span part="line" class="line" aria-hidden="true"></span>
        ${label
          ? html`<span part="label" class="label">${label}</span>
              <span part="line" class="line" aria-hidden="true"></span>`
          : ''}
      </div>
    `;
  }
}

defineElement('cm-divider', CmDivider);

declare global {
  interface HTMLElementTagNameMap {
    'cm-divider': CmDivider;
  }
}
