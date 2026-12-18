import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';
import { defineElement, emit, icon } from '../internal/ui.js';

export type TableAlign = 'start' | 'center' | 'end';
export type TableSortDirection = 'ascending' | 'descending';

export type TableRow = Record<string, unknown>;

export interface TableColumn {
  key: string;
  heading?: string;
  align?: TableAlign;
  width?: string;
  sortable?: boolean;
  render?: (row: TableRow, value: unknown) => unknown;
  sortValue?: (row: TableRow) => unknown;
}

export interface TableSortDetail {
  key: string;
  direction: TableSortDirection | 'none';
}

export function compareTableValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const as = String(a);
  const bs = String(b);
  const an = Number(as);
  const bn = Number(bs);
  if (as.trim() !== '' && bs.trim() !== '' && Number.isFinite(an) && Number.isFinite(bn)) return an - bn;
  return as.localeCompare(bs, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortTableRows(
  rows: TableRow[],
  columns: TableColumn[],
  sortKey: string,
  sortDirection: TableSortDirection,
): TableRow[] {
  if (!sortKey) return rows;
  const column = columns.find((candidate) => candidate.key === sortKey);
  if (!column) return rows;
  const direction = sortDirection === 'descending' ? -1 : 1;
  return rows
    .map((row, index) => ({
      row,
      index,
      value: column.sortValue ? column.sortValue(row) : row[column.key],
    }))
    .sort((a, b) => {
      const compared = compareTableValues(a.value, b.value) * direction;
      return compared !== 0 ? compared : a.index - b.index;
    })
    .map((entry) => entry.row);
}

/**
 * `<cm-table>` — a flat, shadow-DOM data table with semantic table markup.
 *
 * Set `columns` and `rows` as properties:
 *   table.columns = [{ key: 'artist', heading: 'Artist', sortable: true }];
 *   table.rows = [{ artist: 'Mara Vane' }, …];
 */
export class CmTable extends LitElement {
  static properties = {
    columns: { attribute: false },
    rows: { attribute: false },
    caption: { type: String, reflect: true },
    label: { type: String, reflect: true },
    empty: { type: String, reflect: true },
    sortKey: { state: true },
    sortDirection: { state: true },
  };

  declare columns: TableColumn[];
  declare rows: TableRow[];
  declare caption: string;
  declare label: string;
  declare empty: string;
  declare sortKey: string;
  declare sortDirection: TableSortDirection;

  constructor() {
    super();
    this.columns = [];
    this.rows = [];
    this.caption = '';
    this.label = '';
    this.empty = 'No rows.';
    this.sortKey = '';
    this.sortDirection = 'ascending';
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .wrapper {
      inline-size: 100%;
      overflow-x: auto;
      border-block-start: var(--cm-table-edge) solid var(--cm-tone-fg);
      color: inherit;
    }

    .wrapper:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .table {
      inline-size: 100%;
      min-inline-size: var(--cm-table-min-width, 560px);
      border-collapse: collapse;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      line-height: 1.42;
      text-align: start;
    }

    .caption {
      caption-side: top;
      padding: 0 0 10px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.6875rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-align: start;
      text-transform: uppercase;
    }

    .th {
      padding-block: 11px 10px;
      padding-inline: 0 14px;
      border-block-end: var(--cm-table-edge) solid var(--cm-tone-fg);
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.625rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-align: start;
      text-transform: uppercase;
      vertical-align: bottom;
      white-space: nowrap;
    }

    .td {
      padding-block: 11px;
      padding-inline: 0 14px;
      border-block-end: 1px solid color-mix(in srgb, var(--cm-tone-fg), transparent 80%);
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      vertical-align: middle;
    }

    .th:last-child,
    .td:last-child {
      padding-inline-end: 0;
    }

    .align-center {
      text-align: center;
    }

    .align-end {
      text-align: end;
    }

    .sort {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      letter-spacing: inherit;
      text-transform: inherit;
      white-space: nowrap;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
    }

    .sort:hover {
      color: var(--cm-tone-fg);
    }

    .sort:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .align-center .sort {
      justify-content: center;
    }

    .align-end .sort {
      justify-content: flex-end;
    }

    .sort-icon {
      display: inline-grid;
      place-items: center;
      flex: none;
      font-size: 14px;
      opacity: 0.5;
    }

    .sort-icon.is-active {
      color: var(--cm-tone-fg);
      opacity: 1;
    }

    .tbody .row {
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
    }

    .tbody .row:hover {
      background: var(--cm-tone-quiet);
    }

    .tbody .row:last-child .td {
      border-block-end: 0;
    }

    .empty {
      padding: 18px 0;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      text-align: start;
    }

    @media (prefers-reduced-motion: reduce) {
      .tbody .row {
        transition: none;
      }
    }
  `;

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('columns') && this.sortKey) {
      const exists = this.columns.some((column) => column.key === this.sortKey && column.sortable);
      if (!exists) this.sortKey = '';
    }
  }

  private displayRows(): TableRow[] {
    const rows = Array.isArray(this.rows) ? this.rows : [];
    return sortTableRows(rows, this.columns, this.sortKey, this.sortDirection);
  }

  private toggleSort(key: string): void {
    const column = this.columns.find((candidate) => candidate.key === key);
    if (!column?.sortable) return;
    let direction: TableSortDetail['direction'];
    if (this.sortKey !== key) {
      this.sortKey = key;
      this.sortDirection = 'ascending';
      direction = 'ascending';
    } else if (this.sortDirection === 'ascending') {
      this.sortDirection = 'descending';
      direction = 'descending';
    } else {
      this.sortKey = '';
      this.sortDirection = 'ascending';
      direction = 'none';
    }
    const detail: TableSortDetail = { key, direction };
    emit(this, 'cm-table-sort', detail);
  }

  private renderCell(column: TableColumn, row: TableRow) {
    const value = row[column.key];
    const content = column.render ? column.render(row, value) : value;
    if (typeof Node !== 'undefined' && content instanceof Node) {
      return html`<span
        class="cell"
        ${ref((element) => {
          if (!element) return;
          element.textContent = '';
          element.append(content);
        })}
      ></span>`;
    }
    if (content === null || content === undefined) return '';
    return content;
  }

  override render() {
    const columns = Array.isArray(this.columns) ? this.columns : [];
    const rows = this.displayRows();
    const accessibleLabel = this.label || this.caption || 'Table';

    return html`
      <div part="wrapper" class="wrapper" role="region" aria-label=${`${accessibleLabel} table`} tabindex="0">
        <table
          part="table"
          class="table"
          aria-label=${ifDefined(!this.caption ? this.label || 'Table' : undefined)}
        >
          ${this.caption ? html`<caption part="caption" class="caption">${this.caption}</caption>` : ''}
          ${columns.length
            ? html`<colgroup>
                ${columns.map((column) => html`<col style=${column.width ? `width:${column.width}` : ''} />`)}
              </colgroup>`
            : ''}
          <thead part="thead">
            <tr part="row" class="head-row">
              ${columns.map((column) => {
                const sorted = this.sortKey === column.key;
                const heading = column.heading ?? column.key;
                return html`
                  <th
                    part="header"
                    class="th align-${column.align ?? 'start'}"
                    scope="col"
                    aria-sort=${ifDefined(sorted ? this.sortDirection : undefined)}
                  >
                    ${column.sortable
                      ? html`
                          <button part="sort" class="sort" type="button" @click=${() => this.toggleSort(column.key)}>
                            <span>${heading}</span>
                            <span class="sort-icon ${sorted ? 'is-active' : ''}" aria-hidden="true">
                              ${icon(sorted && this.sortDirection === 'ascending' ? 'chevron-up' : 'chevron-down', 2.25)}
                            </span>
                          </button>
                        `
                      : heading}
                  </th>
                `;
              })}
            </tr>
          </thead>
          <tbody part="tbody" class="tbody">
            ${rows.length
              ? rows.map(
                  (row) => html`
                    <tr part="row" class="row">
                      ${columns.map(
                        (column) => html`
                          <td part="cell" class="td align-${column.align ?? 'start'}">
                            ${this.renderCell(column, row)}
                          </td>
                        `,
                      )}
                    </tr>
                  `,
                )
              : html`
                  <tr class="empty-row">
                    <td part="empty" class="empty" colspan=${Math.max(1, columns.length)}>${this.empty}</td>
                  </tr>
                `}
          </tbody>
        </table>
      </div>
    `;
  }
}

defineElement('cm-table', CmTable);

declare global {
  interface HTMLElementTagNameMap {
    'cm-table': CmTable;
  }
}
