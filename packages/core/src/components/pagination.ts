import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, emit, icon } from '../internal/ui.js';

export interface PageChangeDetail {
  page: number;
  previousPage: number;
}

/**
 * `<cm-pagination>` — square page navigation with prev/next and ellipses.
 *
 * Markup:
 *   <cm-pagination page="1" pages="8" label="Line-up pages"></cm-pagination>
 */
export class CmPagination extends LitElement {
  static properties = {
    page: { type: Number, reflect: true },
    pages: { type: Number, reflect: true },
    label: { type: String, reflect: true },
  };

  declare page: number;
  declare pages: number;
  declare label: string;

  constructor() {
    super();
    this.page = 1;
    this.pages = 1;
    this.label = 'Pagination';
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--cm-gutter);
      min-width: 0;
    }

    .btn {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      min-inline-size: 44px;
      min-block-size: 44px;
      margin: 0;
      padding: 0 12px;
      border: 0;
      border-radius: 0;
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      font-weight: 680;
      line-height: 1;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
    }

    .btn:hover:not(:disabled):not(.is-current) {
      background: color-mix(in srgb, var(--cm-tone-quiet), var(--cm-tone-fg) 10%);
    }

    .btn:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .btn.is-current {
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      cursor: default;
    }

    .icon-btn {
      padding: 0;
      font-size: 16px;
    }

    .ellipsis {
      display: inline-grid;
      place-items: center;
      min-inline-size: 24px;
      min-block-size: 44px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      font-weight: 600;
      user-select: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .btn {
        transition: none;
      }
    }
  `;

  protected override updated(changed: PropertyValues<this>): void {
    if (!changed.has('page') && !changed.has('pages')) return;
    const pages = Math.max(1, Math.floor(Number(this.pages) || 1));
    const page = clamp(Math.floor(Number(this.page) || 1), 1, pages);
    if (this.pages !== pages) this.pages = pages;
    if (this.page !== page) this.page = page;
  }

  private pageItems(): Array<number | 'ellipsis'> {
    const pages = Math.max(1, Math.floor(Number(this.pages) || 1));
    const current = clamp(Math.floor(Number(this.page) || 1), 1, pages);
    if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);

    const visible = new Set<number>([1, pages, current - 1, current, current + 1]);
    if (current <= 3) visible.add(2).add(3).add(4);
    if (current >= pages - 2) visible.add(pages - 1).add(pages - 2).add(pages - 3);

    const sorted = [...visible].filter((value) => value >= 1 && value <= pages).sort((a, b) => a - b);
    const items: Array<number | 'ellipsis'> = [];
    let previous = 0;
    for (const value of sorted) {
      if (previous && value - previous > 1) items.push('ellipsis');
      items.push(value);
      previous = value;
    }
    return items;
  }

  private selectPage(next: number): void {
    const pages = Math.max(1, Math.floor(Number(this.pages) || 1));
    const target = clamp(Math.floor(next), 1, pages);
    if (target === this.page) return;
    const previousPage = this.page;
    this.page = target;
    emit(this, 'cm-page-change', { page: target, previousPage } satisfies PageChangeDetail);
  }

  override render() {
    const pages = Math.max(1, Math.floor(Number(this.pages) || 1));
    const current = clamp(Math.floor(Number(this.page) || 1), 1, pages);
    const items = this.pageItems();

    return html`
      <nav part="base" class="nav" aria-label=${this.label || 'Pagination'}>
        <button
          part="prev"
          class="btn icon-btn"
          type="button"
          aria-label="Previous page"
          ?disabled=${current <= 1}
          @click=${() => this.selectPage(current - 1)}
        >
          ${icon('chevron-left', 2.25)}
        </button>
        ${items.map((item) =>
          item === 'ellipsis'
            ? html`<span part="ellipsis" class="ellipsis" aria-hidden="true">…</span>`
            : html`
                <button
                  part=${item === current ? 'button current' : 'button'}
                  class="btn ${item === current ? 'is-current' : ''}"
                  type="button"
                  aria-label=${`Page ${item}`}
                  aria-current=${ifDefined(item === current ? 'page' : undefined)}
                  @click=${() => this.selectPage(item)}
                >
                  ${item}
                </button>
              `,
        )}
        <button
          part="next"
          class="btn icon-btn"
          type="button"
          aria-label="Next page"
          ?disabled=${current >= pages}
          @click=${() => this.selectPage(current + 1)}
        >
          ${icon('chevron-right', 2.25)}
        </button>
      </nav>
    `;
  }
}

defineElement('cm-pagination', CmPagination);

declare global {
  interface HTMLElementTagNameMap {
    'cm-pagination': CmPagination;
  }
}
