import { LitElement, css, html } from 'lit';
import { defineElement, icon } from '../internal/ui.js';
import { ICON_PATHS, type IconName } from '../icons.js';

export type EmptyVariant = 'quiet' | 'solid';

/**
 * `<cm-empty>` — a flat empty-state block.
 *
 * Markup:
 *   <cm-empty heading="No shows match that filter" icon="search">
 *     Try another stage or clear the filter.
 *     <cm-button slot="action" variant="solid">Clear filter</cm-button>
 *   </cm-empty>
 *
 * The icon slot replaces the built-in icon mark. Action content sits in the
 * action slot so buttons and links keep their native focus order.
 */
export class CmEmpty extends LitElement {
  static properties = {
    heading: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    hasAction: { state: true },
  };

  declare heading?: string;
  declare icon?: string;
  declare variant: EmptyVariant;
  declare hasAction: boolean;

  constructor() {
    super();
    this.variant = 'quiet';
    this.hasAction = false;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .empty {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      inline-size: 100%;
      padding: var(--cm-empty-pad, clamp(1.5rem, 4vw, 2.5rem)) 1.25rem;
      border-radius: 0;
      font-family: var(--cm-font-sans);
      text-align: center;
    }

    .variant-quiet {
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
    }

    .variant-solid {
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
    }

    .mark {
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 48px;
      block-size: 48px;
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-size: 24px;
      line-height: 1;
    }

    .mark ::slotted([slot="icon"]) {
      inline-size: 1.2em;
      block-size: 1.2em;
    }

    .copy {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      max-inline-size: 46ch;
    }

    .heading {
      margin: 0;
      max-inline-size: 24ch;
      font-size: clamp(1.125rem, 2vw, 1.4rem);
      font-weight: 720;
      line-height: 1.05;
      letter-spacing: -0.025em;
      text-wrap: balance;
    }

    .body {
      font-size: 0.9rem;
      line-height: 1.5;
    }

    .body ::slotted(p) {
      margin: 0;
    }

    .body ::slotted(p + p) {
      margin-block-start: 8px;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    .actions[hidden] {
      display: none !important;
    }
  `;

  private iconName(): IconName {
    return this.icon && this.icon in ICON_PATHS ? (this.icon as IconName) : 'layers';
  }

  private syncAction(): void {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="action"]');
    this.hasAction = Boolean(slot?.assignedElements({ flatten: true }).length);
  }

  protected override firstUpdated(): void {
    this.syncAction();
  }

  private onActionSlotChange = (): void => {
    this.syncAction();
  };

  override render() {
    const heading = this.heading?.trim();
    return html`
      <div part="base" class="empty variant-${this.variant}">
        <span part="icon" class="mark" aria-hidden="true">
          <slot name="icon">${icon(this.iconName(), 2.25)}</slot>
        </span>
        <div class="copy">
          ${heading ? html`<p part="heading" class="heading">${heading}</p>` : ''}
          <div part="body" class="body"><slot></slot></div>
        </div>
        <div part="action" class="actions" ?hidden=${!this.hasAction}>
          <slot name="action" @slotchange=${this.onActionSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

defineElement('cm-empty', CmEmpty);

declare global {
  interface HTMLElementTagNameMap {
    'cm-empty': CmEmpty;
  }
}
