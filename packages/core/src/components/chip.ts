import { LitElement, css, html } from 'lit';
import { defineElement, emit, icon } from '../internal/ui.js';

export type ChipVariant = 'solid' | 'quiet' | 'outline';

/**
 * `<cm-chip>` — a compact rectangular tag with an optional square remove button.
 *
 * Markup:
 *   <cm-chip>Festival</cm-chip>
 *   <cm-chip removable>Harbour</cm-chip>
 *   <cm-chip variant="outline" removable remove-label="Remove Main Stage">Main Stage</cm-chip>
 *
 * The remove button fires a cancelable `cm-chip-remove` event and removes the
 * chip itself unless the event is prevented.
 */
export class CmChip extends LitElement {
  static properties = {
    variant: { type: String, reflect: true },
    removable: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    removeLabel: { type: String, attribute: 'remove-label', reflect: true },
    itemText: { state: true },
  };

  declare variant: ChipVariant;
  declare removable: boolean;
  declare disabled: boolean;
  declare removeLabel?: string;
  declare itemText: string;

  constructor() {
    super();
    this.variant = 'quiet';
    this.removable = false;
    this.disabled = false;
    this.itemText = '';
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: inline-flex;
      vertical-align: middle;
      max-inline-size: 100%;
      color: var(--cm-tone-fg);
    }

    .base {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-block-size: 28px;
      max-inline-size: 100%;
      padding: 2px 8px;
      border: var(--cm-border) solid transparent;
      border-radius: 0;
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      font-weight: 560;
      line-height: 1.2;
      white-space: nowrap;
    }

    .base.has-remove {
      padding-inline-end: 3px;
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

    .label {
      display: inline-block;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .label ::slotted(svg) {
      inline-size: 1em;
      block-size: 1em;
      vertical-align: -0.125em;
    }

    .remove {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 22px;
      block-size: 22px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 13px;
      line-height: 1;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
    }

    .remove:hover:not(:disabled) {
      background: color-mix(in srgb, currentColor 16%, transparent);
    }

    .remove:focus-visible {
      position: relative;
      z-index: 1;
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .remove:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }

    @media (prefers-reduced-motion: reduce) {
      .remove {
        transition: none;
      }
    }
  `;

  dismiss(): void {
    if (this.disabled) return;
    const event = emit(this, 'cm-chip-remove', { chip: this }, { cancelable: true });
    if (!event.defaultPrevented) this.remove();
  }

  private onRemoveClick = (event: MouseEvent): void => {
    event.stopPropagation();
    this.dismiss();
  };

  private syncText(): void {
    const text = (this.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (this.itemText !== text) this.itemText = text;
  }

  protected override firstUpdated(): void {
    this.syncText();
  }

  private onSlotChange = (): void => {
    this.syncText();
  };

  override render() {
    const removeLabel = this.removeLabel?.trim() || (this.itemText ? `Remove ${this.itemText}` : 'Remove');
    return html`
      <span part="base" class="base variant-${this.variant} ${this.removable ? 'has-remove' : ''}">
        <span part="label" class="label"><slot @slotchange=${this.onSlotChange}></slot></span>
        ${this.removable
          ? html`<button
              part="remove"
              class="remove"
              type="button"
              aria-label=${removeLabel}
              ?disabled=${this.disabled}
              @click=${this.onRemoveClick}
            >
              ${icon('x', 2.4)}
            </button>`
          : ''}
      </span>
    `;
  }
}

defineElement('cm-chip', CmChip);

declare global {
  interface HTMLElementTagNameMap {
    'cm-chip': CmChip;
  }
}
