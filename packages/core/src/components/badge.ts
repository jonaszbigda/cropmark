import { LitElement, css, html } from 'lit';
import { defineElement } from '../internal/ui.js';

export type BadgeVariant = 'solid' | 'quiet' | 'outline';

/**
 * `<cm-badge>` — a square label in the current tone, or its own `tone`.
 */
export class CmBadge extends LitElement {
  static properties = {
    variant: { type: String, reflect: true },
  };

  declare variant: BadgeVariant;

  constructor() {
    super();
    this.variant = 'solid';
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: inline-flex;
      vertical-align: middle;
      max-width: 100%;
    }

    .badge {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      gap: var(--cm-space-1);
      min-block-size: 24px;
      padding: 4px 7px;
      border: var(--cm-border) solid transparent;
      border-radius: 0;
      font-family: var(--cm-font-sans);
      font-size: 0.6875rem;
      font-weight: 680;
      line-height: 1;
      letter-spacing: 0.055em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .variant-solid {
      background: var(--cm-tone-strong);
      background-image: var(--cm-gradient, none);
      color: var(--cm-tone-strong-fg);
      border-color: var(--cm-tone-strong);
    }

    .variant-quiet {
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
    }

    .variant-outline {
      background: transparent;
      color: var(--cm-tone-fg);
      border-color: currentColor;
    }

    ::slotted(svg) {
      inline-size: 1em;
      block-size: 1em;
    }
  `;

  override render() {
    return html`
      <span part="base" class="badge variant-${this.variant}">
        <slot></slot>
      </span>
    `;
  }
}

defineElement('cm-badge', CmBadge);

declare global {
  interface HTMLElementTagNameMap {
    'cm-badge': CmBadge;
  }
}
