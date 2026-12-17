import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

export type BarChartOrientation = 'vertical' | 'horizontal';

export interface BarChartDatum {
  label: string;
  value: number;
  tone?: string;
}

const PALETTE_TONES = new Set(['ink', 'paper', 'grass', 'cobalt', 'sky', 'sun', 'clay', 'plum']);

function barColor(tone: string | undefined): string {
  if (!tone) return 'var(--cm-tone-fg)';
  if (tone === 'custom') return 'var(--cm-custom-bg, var(--cm-tone-fg))';
  return PALETTE_TONES.has(tone) ? `var(--cm-${tone})` : 'var(--cm-tone-fg)';
}

function cleanData(data: BarChartDatum[]): Array<{ label: string; value: number; tone?: string }> {
  if (!Array.isArray(data)) return [];
  return data.map((datum) => ({
    label: String(datum?.label ?? ''),
    value: Number.isFinite(Number(datum?.value)) ? Number(datum?.value) : 0,
    tone: datum?.tone || undefined,
  }));
}

/**
 * `<cm-bar-chart>` — a flat bar chart rendered in HTML, vertical or horizontal.
 *
 * Set data as a property:
 *   const chart = document.querySelector('cm-bar-chart');
 *   chart.data = [
 *     { label: 'Main Stage', value: 18 },
 *     { label: 'Harbour', value: 12, tone: 'grass' },
 *   ];
 *
 * The visual chart is aria-hidden; a visually hidden list carries the same
 * labels and values to assistive tech.
 */
export class CmBarChart extends LitElement {
  static properties = {
    data: { attribute: false },
    orientation: { type: String, reflect: true },
    label: { type: String, reflect: true },
    max: { type: Number, reflect: true },
    suffix: { type: String, reflect: true },
    empty: { type: String, reflect: true },
    hideValues: { type: Boolean, attribute: 'hide-values', reflect: true },
  };

  declare data: BarChartDatum[];
  declare orientation: BarChartOrientation;
  declare label: string;
  declare max?: number;
  declare suffix: string;
  declare empty: string;
  declare hideValues: boolean;

  constructor() {
    super();
    this.data = [];
    this.orientation = 'vertical';
    this.label = '';
    this.suffix = '';
    this.empty = 'No data.';
    this.hideValues = false;
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .base {
      display: block;
      min-width: 0;
    }

    .empty {
      margin: 0;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
    }

    .value,
    .label {
      font-family: var(--cm-font-sans);
      font-variant-numeric: tabular-nums;
    }

    .value {
      position: absolute;
      color: var(--cm-tone-fg);
      font-size: 0.6875rem;
      font-weight: 650;
      line-height: 1.2;
      white-space: nowrap;
    }

    .label {
      min-inline-size: 0;
      overflow: hidden;
      color: var(--cm-tone-muted);
      font-size: 0.6875rem;
      font-weight: 600;
      line-height: 1.25;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .bar {
      position: absolute;
      border-radius: 0;
    }

    /* Vertical layout */
    .vertical .plot {
      padding-block-start: 22px;
    }

    .vertical .tracks {
      position: relative;
      display: grid;
      grid-template-columns: repeat(var(--_count, 1), minmax(0, 1fr));
      gap: var(--cm-bar-chart-gap, 8px);
      block-size: var(--cm-bar-chart-height, 180px);
    }

    .vertical .tracks::before {
      content: '';
      position: absolute;
      inset-inline: 0;
      inset-block-end: var(--_zero, 0%);
      z-index: 1;
      block-size: var(--cm-bar-chart-rule, 2px);
      background: var(--cm-tone-fg);
    }

    .vertical .track {
      position: relative;
      overflow: visible;
      background: var(--cm-tone-quiet);
    }

    .vertical .bar {
      inset-inline: 0;
      z-index: 2;
      background: var(--cm-gradient, none) var(--cm-tone-fg);
    }

    .vertical .value {
      inset-inline: 0;
      z-index: 3;
      text-align: center;
    }

    .vertical .labels {
      display: grid;
      grid-template-columns: repeat(var(--_count, 1), minmax(0, 1fr));
      gap: var(--cm-bar-chart-gap, 8px);
      margin-block-start: 6px;
    }

    .vertical .label {
      text-align: center;
    }

    /* Horizontal layout */
    .horizontal .h-plot {
      display: grid;
      grid-template-columns: var(--cm-bar-chart-label-width, 7rem) minmax(0, 1fr);
      column-gap: 12px;
      padding-inline-end: 3rem;
    }

    .horizontal .h-labels,
    .horizontal .h-tracks {
      display: grid;
      grid-auto-rows: var(--cm-bar-chart-row, 28px);
      gap: var(--cm-bar-chart-gap, 6px);
      align-items: stretch;
    }

    .horizontal .h-label {
      display: flex;
      align-items: center;
    }

    .horizontal .h-track {
      position: relative;
      overflow: visible;
      background: var(--cm-tone-quiet);
    }

    .horizontal .h-tracks {
      position: relative;
    }

    .horizontal .h-tracks::before {
      content: '';
      position: absolute;
      inset-block: 0;
      inset-inline-start: var(--_zero, 0%);
      z-index: 1;
      inline-size: var(--cm-bar-chart-rule, 2px);
      background: var(--cm-tone-fg);
    }

    .horizontal .bar {
      inset-block: 4px;
      z-index: 2;
      background: var(--cm-gradient, none) var(--cm-tone-fg);
    }

    .horizontal .value {
      inset-block: 0;
      z-index: 3;
      display: flex;
      align-items: center;
    }

    .sr-only {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `;

  private formatValue(value: number): string {
    const rounded = Math.round(value * 100) / 100;
    return `${rounded}${this.suffix || ''}`;
  }

  private layout(data: Array<{ label: string; value: number; tone?: string }>) {
    const values = data.map((datum) => datum.value);
    const dataMin = Math.min(0, ...values);
    const dataMax = Math.max(0, ...values);
    const providedMax = Number(this.max);
    const max =
      this.max !== undefined && this.max !== null && Number.isFinite(providedMax) && providedMax >= dataMax
        ? providedMax
        : dataMax;
    const min = dataMin;
    const safeMax = max === min ? min + 1 : max;
    const range = safeMax - min;
    const zeroFrac = (0 - min) / range;
    return { min, max: safeMax, range, zeroFrac };
  }

  private verticalBarStyle(value: number, zeroFrac: number, range: number, tone?: string): string {
    const heightPct = (Math.abs(value) / range) * 100;
    const zeroPct = zeroFrac * 100;
    const geometry =
      value >= 0
        ? `bottom:${zeroPct}%;height:${heightPct}%;`
        : `top:${100 - zeroPct}%;height:${heightPct}%;`;
    return `${geometry}background:var(--cm-gradient, none) ${barColor(tone)};`;
  }

  private verticalValueStyle(value: number, zeroFrac: number, range: number): string {
    const heightPct = (Math.abs(value) / range) * 100;
    const zeroPct = zeroFrac * 100;
    return value >= 0
      ? `bottom:calc(${zeroPct + heightPct}% + 4px);`
      : `top:calc(${100 - zeroPct + heightPct}% + 4px);`;
  }

  private horizontalBarStyle(value: number, zeroFrac: number, range: number, tone?: string): string {
    const widthPct = (Math.abs(value) / range) * 100;
    const zeroPct = zeroFrac * 100;
    const geometry =
      value >= 0
        ? `inset-inline-start:${zeroPct}%;inline-size:${widthPct}%;`
        : `inset-inline-end:${100 - zeroPct}%;inline-size:${widthPct}%;`;
    return `${geometry}background:var(--cm-gradient, none) ${barColor(tone)};`;
  }

  private horizontalValueStyle(value: number, zeroFrac: number, range: number): string {
    const widthPct = (Math.abs(value) / range) * 100;
    const zeroPct = zeroFrac * 100;
    return value >= 0
      ? `inset-inline-start:calc(${zeroPct + widthPct}% + 6px);`
      : `inset-inline-end:calc(${100 - zeroPct + widthPct}% + 6px);`;
  }

  private verticalMarkup(
    bars: Array<{ label: string; value: number; tone?: string }>,
    zeroFrac: number,
    range: number,
  ) {
    return html`
      <div class="visual vertical" aria-hidden="true">
        <div part="plot" class="plot">
          <div class="tracks" style=${`--_zero:${zeroFrac * 100}%;`}>
            ${bars.map(
              (bar) => html`
                <div part="track" class="track">
                  ${this.hideValues
                    ? ''
                    : html`<span part="value" class="value" style=${this.verticalValueStyle(bar.value, zeroFrac, range)}>
                        ${this.formatValue(bar.value)}
                      </span>`}
                  <div part="bar" class="bar" style=${this.verticalBarStyle(bar.value, zeroFrac, range, bar.tone)}></div>
                </div>
              `,
            )}
          </div>
        </div>
        <div part="labels" class="labels">
          ${bars.map((bar) => html`<span part="label" class="label" title=${bar.label}>${bar.label}</span>`)}
        </div>
      </div>
    `;
  }

  private horizontalMarkup(
    bars: Array<{ label: string; value: number; tone?: string }>,
    zeroFrac: number,
    range: number,
  ) {
    return html`
      <div class="visual horizontal" aria-hidden="true">
        <div part="plot" class="h-plot">
          <div class="h-labels">
            ${bars.map((bar) => html`<span part="label" class="label h-label" title=${bar.label}>${bar.label}</span>`)}
          </div>
          <div class="h-tracks" style=${`--_zero:${zeroFrac * 100}%;`}>
            ${bars.map(
              (bar) => html`
                <div part="track" class="h-track">
                  ${this.hideValues
                    ? ''
                    : html`<span part="value" class="value" style=${this.horizontalValueStyle(bar.value, zeroFrac, range)}>
                        ${this.formatValue(bar.value)}
                      </span>`}
                  <div part="bar" class="bar" style=${this.horizontalBarStyle(bar.value, zeroFrac, range, bar.tone)}></div>
                </div>
              `,
            )}
          </div>
        </div>
      </div>
    `;
  }

  override render() {
    const bars = cleanData(this.data);
    if (bars.length === 0) {
      return html`
        <div
          part="base"
          class="base"
          role="group"
          aria-label=${ifDefined(this.label || undefined)}
        >
          <p part="empty" class="empty">${this.empty}</p>
        </div>
      `;
    }
    const { zeroFrac, range } = this.layout(bars);
    const orientation = this.orientation === 'horizontal' ? 'horizontal' : 'vertical';

    return html`
      <div
        part="base"
        class="base ${orientation}"
        role="group"
        aria-label=${ifDefined(this.label || undefined)}
        style=${`--_count:${bars.length};`}
      >
        ${orientation === 'horizontal'
          ? this.horizontalMarkup(bars, zeroFrac, range)
          : this.verticalMarkup(bars, zeroFrac, range)}
        <ul part="data" class="sr-only">
          ${bars.map(
            (bar) => html`<li>${bar.label ? `${bar.label}: ` : ''}${this.formatValue(bar.value)}</li>`,
          )}
        </ul>
      </div>
    `;
  }
}

defineElement('cm-bar-chart', CmBarChart);

declare global {
  interface HTMLElementTagNameMap {
    'cm-bar-chart': CmBarChart;
  }
}
