import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

/**
 * `<cm-skeleton>` — a flat loading placeholder.
 *
 * Markup:
 *   <cm-skeleton width="60%" height="1rem"></cm-skeleton>
 *   <cm-skeleton lines="3" width="80%" label="Loading line-up"></cm-skeleton>
 *
 * Without a label it is hidden from assistive tech. With a label it becomes
 * a role="status" live status block announcing the loading text.
 */
export class CmSkeleton extends LitElement {
  static properties = {
    width: { type: String, reflect: true },
    height: { type: String, reflect: true },
    lines: { type: Number, reflect: true },
    label: { type: String, reflect: true },
  };

  declare width: string;
  declare height: string;
  declare lines: number;
  declare label?: string;

  constructor() {
    super();
    this.width = '100%';
    this.height = '0.875rem';
    this.lines = 1;
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .base {
      display: flex;
      flex-direction: column;
      gap: var(--cm-skeleton-gap, 8px);
      max-inline-size: 100%;
    }

    .bar {
      display: block;
      max-inline-size: 100%;
      border-radius: 0;
      background: var(--cm-gradient, none) var(--cm-tone-quiet);
      animation: cm-skeleton-blink var(--cm-skeleton-dur, 1100ms) step-end infinite;
    }

    @keyframes cm-skeleton-blink {
      0%,
      49.9% {
        opacity: 1;
      }
      50%,
      100% {
        opacity: 0.55;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .bar {
        animation: none;
      }
    }
  `;

  override render() {
    const count = Math.max(1, Math.floor(Number(this.lines) || 1));
    const width = this.width || '100%';
    const height = this.height || '0.875rem';
    const bars = Array.from({ length: count }, (_, index) => {
      const barWidth = count > 1 && index === count - 1 ? '60%' : '100%';
      return html`<span
        part="bar"
        class="bar"
        aria-hidden="true"
        style=${`inline-size:${barWidth};block-size:${height};`}
      ></span>`;
    });

    return html`
      <div
        part="base"
        class="base"
        style=${`inline-size:${width};`}
        role=${this.label ? 'status' : 'presentation'}
        aria-label=${ifDefined(this.label || undefined)}
        aria-busy=${ifDefined(this.label ? 'true' : undefined)}
        aria-hidden=${ifDefined(this.label ? undefined : 'true')}
      >
        ${bars}
      </div>
    `;
  }
}

defineElement('cm-skeleton', CmSkeleton);

declare global {
  interface HTMLElementTagNameMap {
    'cm-skeleton': CmSkeleton;
  }
}
