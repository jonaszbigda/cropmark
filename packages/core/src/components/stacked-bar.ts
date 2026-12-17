import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

export interface StackedBarSegment {
  label: string;
  value: number;
  tone?: string;
}

const PALETTE_TONES = new Set(['ink', 'paper', 'grass', 'cobalt', 'sky', 'sun', 'clay', 'plum']);
const DEFAULT_TONES = ['cobalt', 'grass', 'sun', 'clay', 'plum', 'sky'] as const;

function segmentColor(tone: string): string {
  if (tone === 'custom') return 'var(--cm-custom-bg, var(--cm-tone-fg))';
  return PALETTE_TONES.has(tone) ? `var(--cm-${tone})` : 'var(--cm-tone-fg)';
}

function cleanSegments(data: StackedBarSegment[]): Array<{ label: string; value: number; tone: string }> {
  if (!Array.isArray(data)) return [];
  return data.map((segment, index) => {
    const raw = Number(segment?.value);
    const tone = segment?.tone && (PALETTE_TONES.has(segment.tone) || segment.tone === 'custom')
      ? segment.tone
      : DEFAULT_TONES[index % DEFAULT_TONES.length]!;
    return {
      label: String(segment?.label ?? ''),
      value: Number.isFinite(raw) ? Math.max(0, raw) : 0,
      tone,
    };
  });
}

/**
 * `<cm-stacked-bar>` — a single flat composition bar with a segmented legend.
 *
 * Set data as a property:
 *   const bar = document.querySelector('cm-stacked-bar');
 *   bar.data = [
 *     { label: 'Main Stage', value: 50, tone: 'cobalt' },
 *     { label: 'Harbour', value: 30, tone: 'grass' },
 *   ];
 *
 * Optional `total` sets the denominator; if it is larger than the segment sum
 * the remaining track stays quiet. Omit `tone` to cycle through the palette.
 */
export class CmStackedBar extends LitElement {
  static properties = {
    data: { attribute: false },
    label: { type: String, reflect: true },
    total: { type: Number, reflect: true },
    suffix: { type: String, reflect: true },
    empty: { type: String, reflect: true },
    hideLegend: { type: Boolean, attribute: 'hide-legend', reflect: true },
  };

  declare data: StackedBarSegment[];
  declare label: string;
  declare total?: number;
  declare suffix: string;
  declare empty: string;
  declare hideLegend: boolean;

  constructor() {
    super();
    this.data = [];
    this.label = '';
    this.suffix = '';
    this.empty = 'No data.';
    this.hideLegend = false;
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
      gap: 10px;
      min-width: 0;
    }

    .bar {
      display: flex;
      inline-size: 100%;
      block-size: var(--cm-stacked-bar-height, 16px);
      overflow: hidden;
      border-radius: 0;
      background: var(--cm-tone-quiet);
    }

    .segment {
      display: block;
      flex: none;
      block-size: 100%;
      border-radius: 0;
    }

    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
      margin: 0;
      padding: 0;
      list-style: none;
      font-family: var(--cm-font-sans);
      font-size: 0.75rem;
      line-height: 1.3;
    }

    .legend[hidden] {
      display: none !important;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .swatch {
      display: block;
      flex: none;
      inline-size: 11px;
      block-size: 11px;
      border-radius: 0;
    }

    .legend-label {
      font-weight: 600;
    }

    .legend-value {
      color: var(--cm-tone-muted);
      font-variant-numeric: tabular-nums;
    }

    .empty {
      margin: 0;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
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

  override render() {
    const segments = cleanSegments(this.data);
    if (segments.length === 0) {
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
    const sum = segments.reduce((total, segment) => total + segment.value, 0);
    const provided = Number(this.total);
    const denominator =
      this.total !== undefined && this.total !== null && Number.isFinite(provided) && provided > 0
        ? Math.max(provided, sum)
        : sum || 1;

    return html`
      <div
        part="base"
        class="base"
        role="group"
        aria-label=${ifDefined(this.label || undefined)}
      >
        <div part="bar" class="bar" aria-hidden="true">
          ${segments.map((segment) => {
            const width = (segment.value / denominator) * 100;
            return html`<span
              part="segment"
              class="segment"
              style=${`inline-size:${width}%;background:${segmentColor(segment.tone)};`}
            ></span>`;
          })}
        </div>
        <ul part="legend" class="legend" aria-hidden="true" ?hidden=${this.hideLegend}>
          ${segments.map(
            (segment) => html`
              <li class="legend-item">
                <span class="swatch" style=${`background:${segmentColor(segment.tone)};`}></span>
                <span class="legend-label">${segment.label}</span>
                <span class="legend-value">${this.formatValue(segment.value)}</span>
              </li>
            `,
          )}
        </ul>
        <ul part="data" class="sr-only">
          ${segments.map(
            (segment) => html`<li>${segment.label ? `${segment.label}: ` : ''}${this.formatValue(segment.value)}</li>`,
          )}
        </ul>
      </div>
    `;
  }
}

defineElement('cm-stacked-bar', CmStackedBar);

declare global {
  interface HTMLElementTagNameMap {
    'cm-stacked-bar': CmStackedBar;
  }
}
