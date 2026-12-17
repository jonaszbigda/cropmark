import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

/**
 * `<cm-breadcrumb>` — one breadcrumb item inside `<cm-breadcrumbs>`.
 */
export class CmBreadcrumb extends LitElement {
  static properties = {
    href: { type: String, reflect: true },
    current: { type: Boolean, reflect: true },
  };

  declare href?: string;
  declare current: boolean;

  constructor() {
    super();
    this.current = false;
  }

  static styles = css`
    :host {
      display: inline-flex;
      align-items: center;
      min-width: 0;
      max-width: 100%;
      color: inherit;
    }

    .crumb {
      display: inline-flex;
      align-items: center;
      min-width: 0;
    }

    .link,
    .current {
      min-width: 0;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 0.6875rem;
      font-weight: 600;
      line-height: 1.3;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      overflow-wrap: anywhere;
    }

    .link {
      text-decoration: none;
    }

    .link:hover {
      color: var(--cm-tone-focus);
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 4px;
    }

    .link:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .current {
      font-weight: 700;
    }

    .separator {
      margin-inline: 8px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.6875rem;
      font-weight: 600;
      line-height: 1;
      user-select: none;
    }

    :host(:last-child) .separator {
      display: none;
    }
  `;

  override render() {
    const isLink = Boolean(this.href) && !this.current;
    return html`
      <span part="base" class="crumb">
        ${isLink
          ? html`<a part="link" class="link" href=${this.href}><slot></slot></a>`
          : html`<span
              part="current"
              class="current"
              aria-current=${ifDefined(this.current ? 'page' : undefined)}
            >
              <slot></slot>
            </span>`}
        <span part="separator" class="separator" aria-hidden="true">/</span>
      </span>
    `;
  }
}

/**
 * `<cm-breadcrumbs>` — an accessible breadcrumb trail.
 *
 * Markup:
 *   <cm-breadcrumbs label="Breadcrumb">
 *     <cm-breadcrumb href="/">Home</cm-breadcrumb>
 *     <cm-breadcrumb href="/docs">Docs</cm-breadcrumb>
 *     <cm-breadcrumb current>Components</cm-breadcrumb>
 *   </cm-breadcrumbs>
 */
export class CmBreadcrumbs extends LitElement {
  static properties = {
    label: { type: String, reflect: true },
  };

  declare label: string;

  constructor() {
    super();
    this.label = 'Breadcrumb';
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .nav {
      min-width: 0;
    }

    .list {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0;
      min-width: 0;
    }

    ::slotted(cm-breadcrumb) {
      display: inline-flex;
      align-items: center;
      min-width: 0;
    }
  `;

  override render() {
    return html`
      <nav part="base" class="nav" aria-label=${this.label || 'Breadcrumb'}>
        <div part="list" class="list">
          <slot></slot>
        </div>
      </nav>
    `;
  }
}

defineElement('cm-breadcrumb', CmBreadcrumb);
defineElement('cm-breadcrumbs', CmBreadcrumbs);

declare global {
  interface HTMLElementTagNameMap {
    'cm-breadcrumb': CmBreadcrumb;
    'cm-breadcrumbs': CmBreadcrumbs;
  }
}
