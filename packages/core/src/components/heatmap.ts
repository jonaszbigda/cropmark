import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement } from '../internal/ui.js';

/**
 * `<cm-heatmap>` — a flat grid of colour blocks, one per value.
 *
 * Set values as a property:
 *   const map = document.querySelector('cm-heatmap');
 *   map.columns = 7;
 *   map.values = [0, 2, 5, 3, 1, 0, 4];
 *
 * Cells mix the current tone foreground over its background in stepped
 * percentages. Empty cells use the tone quiet surface. A visually hidden
 * table mirrors the data for assistive tech.
 */
export class CmHeatmap extends LitElement {
  static properties = {
    values: { attribute: false },
    columns: { type: Number, reflect: true },
    label: { type: String, reflect: true },
    max: { type: Number, reflect: true },
    levels: { type: Number, reflect: true },
    empty: { type: String, reflect: true },
  };

  declare values: number[];
  declare columns: number;
  declare label: string;
  declare max?: number;
  declare levels: number;
  declare empty: string;

  constructor() {
    super();
    this.values = [];
    this.columns = 7;
    this.label = '';
    this.levels = 4;
    this.empty = 'No data.';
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

    .grid {
      display: grid;
      grid-template-columns: repeat(var(--_cols, 7), var(--cm-heatmap-cell, 16px));
      gap: var(--cm-heatmap-gap, 2px);
      inline-size: max-content;
      max-inline-size: 100%;
      overflow-x: auto;
    }

    .cell {
      display: block;
      inline-size: var(--cm-heatmap-cell, 16px);
      block-size: var(--cm-heatmap-cell, 16px);
      border-radius: 0;
      background: var(--cm-tone-quiet);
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

  private cleanValues(): number[] {
    return Array.isArray(this.values)
      ? this.values.map((value) => (Number.isFinite(Number(value)) ? Number(value) : 0))
      : [];
  }

  private columnCount(): number {
    return Math.max(1, Math.floor(Number(this.columns) || 7));
  }

  private levelCount(): number {
    return Math.max(1, Math.floor(Number(this.levels) || 4));
  }

  private maxValue(values: number[]): number {
    const dataMax = Math.max(0, ...values);
    const provided = Number(this.max);
    if (this.max !== undefined && this.max !== null && Number.isFinite(provided) && provided >= dataMax) {
      return provided || 1;
    }
    return dataMax || 1;
  }

  override render() {
    const values = this.cleanValues();
    if (values.length === 0) {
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
    const columns = this.columnCount();
    const levels = this.levelCount();
    const max = this.maxValue(values);
    const rows: number[][] = [];
    for (let index = 0; index < values.length; index += columns) {
      rows.push(values.slice(index, index + columns));
    }
    const cells = values.map((raw, index) => {
      const value = Math.max(0, raw);
      const ratio = value <= 0 ? 0 : clamp(value / max, 0, 1);
      const level = value <= 0 ? 0 : Math.min(levels, Math.max(1, Math.ceil(ratio * levels)));
      const percent = Math.round((level / levels) * 100);
      const style =
        level === 0
          ? ''
          : `background:color-mix(in srgb, var(--cm-tone-fg) ${percent}%, var(--cm-tone-bg));`;
      return html`<span
        part="cell"
        class="cell"
        data-level=${level}
        data-index=${index}
        style=${style}
      ></span>`;
    });

    return html`
      <div
        part="base"
        class="base"
        role="group"
        aria-label=${ifDefined(this.label || undefined)}
        style=${`--_cols:${columns};`}
      >
        <div part="grid" class="grid" aria-hidden="true">${cells}</div>
        <table class="sr-only">
          <caption>
            ${this.label || 'Heatmap'}
          </caption>
          <tbody>
            ${rows.map(
              (row, rowIndex) => html`
                <tr>
                  <th scope="row">Row ${rowIndex + 1}</th>
                  ${row.map((value) => html`<td>${value}</td>`)}
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }
}

defineElement('cm-heatmap', CmHeatmap);

declare global {
  interface HTMLElementTagNameMap {
    'cm-heatmap': CmHeatmap;
  }
}
