import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, emit, icon, nextId } from '../internal/ui.js';

/**
 * `<cm-accordion-item>` — one tile of an accordion.
 * Use inside `<cm-accordion>`.
 */
export class CmAccordionItem extends LitElement {
  static properties = {
    heading: { type: String, reflect: true },
    open: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare heading: string;
  declare open: boolean;
  declare disabled: boolean;

  private readonly triggerId = nextId('cm-accordion-trigger');
  private readonly panelId = nextId('cm-accordion-panel');

  constructor() {
    super();
    this.heading = '';
    this.open = false;
    this.disabled = false;
  }

  static styles = css`
    :host {
      display: block;
      color: var(--cm-tone-quiet-fg);
      background: var(--cm-tone-quiet);
      border-block-end: var(--cm-accordion-edge) solid transparent;
      transition: border-color var(--cm-dur-fast) var(--cm-ease);
    }

    :host([open]) {
      border-block-end-color: var(--cm-tone-fg);
    }

    .heading {
      margin: 0;
      font: inherit;
    }

    .trigger {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--cm-space-4);
      inline-size: 100%;
      min-block-size: 58px;
      margin: 0;
      padding: 14px 18px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 1rem;
      font-weight: 650;
      line-height: 1.3;
      text-align: start;
      cursor: pointer;
      appearance: none;
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
      -webkit-tap-highlight-color: transparent;
    }

    .trigger:hover:not(:disabled) {
      background: color-mix(in srgb, var(--cm-tone-quiet), var(--cm-tone-fg) 7%);
    }

    .trigger:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: -3px;
    }

    .trigger:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .mark {
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 28px;
      block-size: 28px;
      border: var(--cm-border) solid currentColor;
      font-size: 15px;
    }

    :host([open]) .mark {
      background: var(--cm-tone-fg);
      color: var(--cm-tone-quiet);
    }

    .panel {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows var(--cm-dur) var(--cm-ease);
    }

    .panel[data-open] {
      grid-template-rows: 1fr;
    }

    .inner {
      min-block-size: 0;
      overflow: hidden;
    }

    .content {
      padding-block: 0 20px;
      padding-inline: 18px;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      line-height: 1.55;
    }

    @media (prefers-reduced-motion: reduce) {
      .panel {
        transition: none;
      }
    }
  `;

  toggle(): void {
    if (this.disabled) return;
    this.open = !this.open;
    emit(this, 'cm-accordion-toggle', { open: this.open, item: this });
  }

  focusHeader(): void {
    this.shadowRoot?.querySelector<HTMLButtonElement>('[data-accordion-trigger]')?.focus();
  }

  override render() {
    return html`
      <section part="base" class="item">
        <h3 part="heading" class="heading">
          <button
            part="trigger"
            class="trigger"
            type="button"
            id=${this.triggerId}
            data-accordion-trigger
            aria-expanded=${String(this.open)}
            aria-controls=${this.panelId}
            ?disabled=${this.disabled}
            @click=${this.toggle}
          >
            <span class="label"><slot name="heading">${this.heading}</slot></span>
            <span class="mark" aria-hidden="true">${icon(this.open ? 'minus' : 'plus', 2.5)}</span>
          </button>
        </h3>
        <div
          part="panel"
          class="panel"
          id=${this.panelId}
          role="region"
          aria-labelledby=${this.triggerId}
          ?data-open=${this.open}
          ?inert=${!this.open}
        >
          <div class="inner">
            <div class="content"><slot></slot></div>
          </div>
        </div>
      </section>
    `;
  }
}

/**
 * `<cm-accordion>` — a tight stack of collapsible tiles.
 * Single-open by default; add `multiple` to allow several open at once.
 */
export class CmAccordion extends LitElement {
  static properties = {
    multiple: { type: Boolean, reflect: true },
    label: { type: String, reflect: true },
  };

  declare multiple: boolean;
  declare label?: string;

  constructor() {
    super();
    this.multiple = false;
  }

  static styles = css`
    :host {
      display: block;
      color: var(--cm-tone-fg);
    }

    .items {
      display: flex;
      flex-direction: column;
      gap: var(--cm-gutter);
    }
  `;

  protected override firstUpdated(): void {
    if (!this.multiple) this.closeExtras();
  }

  private get items(): CmAccordionItem[] {
    return Array.from(this.children).filter((child): child is CmAccordionItem => child.tagName === 'CM-ACCORDION-ITEM');
  }

  private closeExtras(keep?: CmAccordionItem): void {
    if (this.multiple) return;
    let seen = false;
    for (const item of this.items) {
      if (!item.open) continue;
      if (item === keep || (!keep && !seen)) {
        seen = true;
        continue;
      }
      item.open = false;
    }
  }

  private onToggle = (event: CustomEvent<{ open: boolean; item: CmAccordionItem }>): void => {
    if (event.detail.open && !this.multiple) {
      this.closeExtras(event.detail.item);
    }
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const path = event.composedPath();
    const trigger = path.find(
      (node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('data-accordion-trigger'),
    );
    if (!trigger) return;

    const items = this.items.filter((item) => !item.disabled);
    const currentItem = path.find((node): node is CmAccordionItem => node instanceof CmAccordionItem);
    const current = currentItem ? items.indexOf(currentItem) : -1;
    if (current < 0) return;

    event.preventDefault();
    let next = current;
    if (event.key === 'ArrowDown') next = (current + 1) % items.length;
    if (event.key === 'ArrowUp') next = (current - 1 + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    items[next]?.focusHeader();
  };

  override render() {
    return html`
      <div
        part="base"
        class="items"
        role="presentation"
        aria-label=${ifDefined(this.label || undefined)}
        @cm-accordion-toggle=${this.onToggle}
        @keydown=${this.onKeydown}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement('cm-accordion-item', CmAccordionItem);
defineElement('cm-accordion', CmAccordion);

declare global {
  interface HTMLElementTagNameMap {
    'cm-accordion': CmAccordion;
    'cm-accordion-item': CmAccordionItem;
  }
}
