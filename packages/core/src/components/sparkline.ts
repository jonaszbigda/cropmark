import { LitElement, css, html, svg, type SVGTemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

export type SparklineVariant = 'line' | 'bars';

/**
 * `<cm-sparkline>` — a small, flat inline chart.
 *
 * Set values as a property:
 *   const chart = document.querySelector('cm-sparkline');
 *   chart.values = [12, 18, 9, 24, 21];
 *
 * `variant="line"` (default) draws a crisp polyline scaled to the data range;
 * `variant="bars"` draws square bars from a zero baseline.
 */
export class CmSparkline extends LitElement {
  static properties = {
    values: { attribute: false },
    variant: { type: String, reflect: true },
    label: { type: String, reflect: true },
    width: { type: String, reflect: true },
    height: { type: String, reflect: true },
  };

  declare values: number[];
  declare variant: SparklineVariant;
  declare label: string;
  declare width: string;
  declare height: string;

  constructor() {
    super();
    this.values = [];
    this.variant = 'line';
    this.label = '';
    this.width = '100%';
    this.height = '40px';
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .frame {
      display: block;
      max-inline-size: 100%;
    }

    .base {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      overflow: visible;
    }

    .line {
      fill: none;
      stroke: currentColor;
      stroke-width: var(--cm-sparkline-stroke, 2px);
      stroke-linecap: square;
      stroke-linejoin: miter;
      vector-effect: non-scaling-stroke;
    }

    .bar {
      fill: currentColor;
    }
  `;

  private numericValues(): number[] {
    return Array.isArray(this.values)
      ? this.values.map((value) => Number(value)).filter((value) => Number.isFinite(value))
      : [];
  }

  private lineMarkup(values: number[]): SVGTemplateResult | null {
    if (values.length === 0) return null;
    if (values.length === 1) {
      return svg`<polyline part="line" class="line" points="0,20 100,20"></polyline>`;
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const padY = 3;
    const plotHeight = 40 - padY * 2;
    const points = values
      .map((value, index) => {
        const x = (index / (values.length - 1)) * 100;
        const y = padY + (1 - (value - min) / span) * plotHeight;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
    return svg`<polyline part="line" class="line" points=${points}></polyline>`;
  }

  private barsMarkup(values: number[]): SVGTemplateResult[] | null {
    if (values.length === 0) return null;
    const count = values.length;
    const gap = count > 1 ? Math.min(2, 30 / count) : 0;
    const barWidth = (100 - gap * (count - 1)) / count;
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const range = max - min || 1;
    const top = 2;
    const plotHeight = 36;
    const scale = (value: number): number => top + ((max - value) / range) * plotHeight;
    const zeroY = scale(0);
    return values.map((value, index) => {
      const valueY = scale(value);
      const y = Math.min(valueY, zeroY);
      const height = Math.abs(valueY - zeroY);
      const x = index * (barWidth + gap);
      return svg`<rect
        part="bar"
        class="bar"
        x=${x.toFixed(2)}
        y=${y.toFixed(2)}
        width=${barWidth.toFixed(2)}
        height=${height.toFixed(2)}
      ></rect>`;
    });
  }

  override render() {
    const values = this.numericValues();
    const width = this.width || '100%';
    const height = this.height || '40px';
    const labelled = Boolean(this.label);
    const chart = svg`
      <svg
        part="base"
        class="base"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        role=${labelled ? 'img' : 'presentation'}
        aria-label=${ifDefined(labelled ? this.label : undefined)}
        aria-hidden=${ifDefined(labelled ? undefined : 'true')}
      >
        ${this.variant === 'bars' ? this.barsMarkup(values) : this.lineMarkup(values)}
      </svg>
    `;
    return html`
      <div part="frame" class="frame" style=${`inline-size:${width};block-size:${height};`}>${chart}</div>
    `;
  }
}

defineElement('cm-sparkline', CmSparkline);

declare global {
  interface HTMLElementTagNameMap {
    'cm-sparkline': CmSparkline;
  }
}
