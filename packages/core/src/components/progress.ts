import { LitElement, css, html } from 'lit';
import { clamp, defineElement } from '../internal/ui.js';

/**
 * `<cm-progress>` — a single flat progress line.
 * No pill ends, no stripes, no segment ticks: one track and one fill.
 */
export class CmProgress extends LitElement {
  static properties = {
    value: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    label: { type: String, reflect: true },
  };

  declare value: number;
  declare max: number;
  declare label?: string;

  constructor() {
    super();
    this.value = 0;
    this.max = 100;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .track {
      position: relative;
      inline-size: 100%;
      block-size: 6px;
      overflow: hidden;
      background: var(--cm-tone-quiet);
    }

    .fill {
      block-size: 100%;
      inline-size: var(--_pct, 0%);
      background-color: var(--cm-tone-fg);
      background-image: var(--cm-gradient, none);
      transition: inline-size var(--cm-dur) var(--cm-ease);
    }

    @media (prefers-reduced-motion: reduce) {
      .fill {
        transition: none;
      }
    }
  `;

  private percentage(): { current: number; max: number; percent: number } {
    const max = this.max > 0 ? this.max : 100;
    const current = clamp(Number.isFinite(this.value) ? this.value : 0, 0, max);
    return { current, max, percent: clamp((current / max) * 100, 0, 100) };
  }

  private syncFill(): void {
    const fill = this.shadowRoot?.querySelector<HTMLElement>('.fill');
    if (fill) fill.style.setProperty('--_pct', `${this.percentage().percent}%`);
  }

  protected override firstUpdated(): void {
    // Lit hydration keeps the server-rendered inline style, so set the fill
    // width imperatively once the real value is known on the client.
    this.syncFill();
  }

  protected override updated(): void {
    this.syncFill();
  }

  override render() {
    const { current, max, percent } = this.percentage();

    return html`
      <div
        part="base"
        class="track"
        role="progressbar"
        aria-label=${this.label || 'Progress'}
        aria-valuemin="0"
        aria-valuemax=${max}
        aria-valuenow=${current}
      >
        <div part="fill" class="fill" style="--_pct: ${percent}%"></div>
      </div>
    `;
  }
}

defineElement('cm-progress', CmProgress);

declare global {
  interface HTMLElementTagNameMap {
    'cm-progress': CmProgress;
  }
}
