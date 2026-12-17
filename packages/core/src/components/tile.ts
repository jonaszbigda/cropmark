import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

/**
 * `<cm-tile>` — the base surface.
 * Inherits its tone context from the nearest `[tone]` / `[data-tone]` element,
 * or sets one with its own `tone` attribute. With `href` it becomes a link
 * that fills the whole tile.
 */
export class CmTile extends LitElement {
  static properties = {
    href: { type: String, reflect: true },
    target: { type: String, reflect: true },
    rel: { type: String, reflect: true },
    download: { type: String, reflect: true },
    variant: { type: String, reflect: true },
  };

  declare href?: string;
  declare target?: string;
  declare rel?: string;
  declare download?: string;
  declare variant: 'solid' | 'quiet';

  constructor() {
    super();
    this.variant = 'solid';
  }

  static styles = css`
    :host {
      --_surface: var(--cm-tone-bg);
      --_surface-image: var(--cm-tone-bg-image, none);
      --_ink: var(--cm-tone-fg);
      box-sizing: border-box;
      display: block;
      min-width: 0;
      border: var(--cm-edge) solid var(--cm-edge-color);
      border-radius: 0;
      background: var(--_surface-image) var(--_surface);
      color: var(--_ink);
      -webkit-tap-highlight-color: transparent;
    }

    :host([variant="quiet"]) {
      --_surface: var(--cm-tone-quiet);
      --_surface-image: none;
      --_ink: var(--cm-tone-quiet-fg);
    }

    .surface {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      block-size: 100%;
      min-block-size: 100%;
      padding: var(--cm-tile-pad, var(--cm-space-6));
      color: inherit;
      background: transparent;
      text-decoration: none;
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
    }

    a.surface {
      cursor: pointer;
    }

    a.surface:hover {
      background: color-mix(in srgb, var(--_ink) 8%, transparent);
    }

    a.surface:active {
      background: color-mix(in srgb, var(--_ink) 15%, transparent);
      transform: translateY(1px);
    }

    a.surface:focus-visible {
      outline: 3px solid var(--cm-tone-focus);
      outline-offset: -3px;
    }

    @media (prefers-reduced-motion: reduce) {
      a.surface:active {
        transform: none;
      }
    }
  `;

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('rel') && this.target === '_blank' && !this.rel) {
      this.rel = 'noopener noreferrer';
    }
  }

  override render() {
    if (this.href) {
      return html`
        <a
          part="surface"
          class="surface"
          href=${this.href}
          target=${ifDefined(this.target || undefined)}
          rel=${ifDefined(this.rel || undefined)}
          download=${ifDefined(this.download || undefined)}
        >
          <slot></slot>
        </a>
      `;
    }

    return html`
      <div part="surface" class="surface">
        <slot></slot>
      </div>
    `;
  }
}

defineElement('cm-tile', CmTile);

declare global {
  interface HTMLElementTagNameMap {
    'cm-tile': CmTile;
  }
}
