import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { cx, defineElement, type Size } from '../internal/ui.js';

export type ButtonVariant = 'solid' | 'outline' | 'quiet' | 'accent' | 'danger';

/**
 * `<cm-button>` — square action.
 * Solid buttons invert the current tone, so they remain legible on every
 * colour block. Accent uses the semantic action colour.
 */
export class CmButton extends LitElement {
  static formAssociated = true;

  static properties = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    type: { type: String, reflect: true },
    href: { type: String, reflect: true },
    target: { type: String, reflect: true },
    rel: { type: String, reflect: true },
    download: { type: String, reflect: true },
    label: { type: String, reflect: true },
    iconOnly: { type: Boolean, attribute: 'icon-only', reflect: true },
  };

  declare variant: ButtonVariant;
  declare size: Size;
  declare disabled: boolean;
  declare type: 'button' | 'submit' | 'reset';
  declare href?: string;
  declare target?: string;
  declare rel?: string;
  declare download?: string;
  declare label?: string;
  declare iconOnly: boolean;

  private internals?: ElementInternals;

  constructor() {
    super();
    this.variant = 'solid';
    this.size = 'md';
    this.disabled = false;
    this.type = 'button';
    this.iconOnly = false;
    if (typeof this.attachInternals === 'function') {
      this.internals = this.attachInternals();
    }
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_h: 44px;
      --_pad: 18px;
      --_fs: 0.8125rem;
      display: inline-block;
      vertical-align: middle;
      max-width: 100%;
    }

    :host([size="sm"]) {
      --_h: 36px;
      --_pad: 12px;
      --_fs: 0.75rem;
    }

    :host([size="lg"]) {
      --_h: 52px;
      --_pad: 24px;
      --_fs: 0.9375rem;
    }

    .btn {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--cm-space-2);
      inline-size: 100%;
      block-size: var(--_h);
      min-inline-size: var(--_h);
      margin: 0;
      padding: 0 var(--_pad);
      border: var(--cm-border) solid transparent;
      border-radius: 0;
      font-family: var(--cm-font-sans);
      font-size: var(--_fs);
      font-weight: 700;
      font-stretch: 100%;
      line-height: 1;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease),
        transform var(--cm-dur-fast) var(--cm-ease);
    }

    .btn:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .btn:active:not(:disabled):not([aria-disabled="true"]) {
      transform: translateY(1px);
    }

    .btn:disabled,
    .btn[aria-disabled="true"] {
      opacity: 0.42;
      cursor: not-allowed;
      pointer-events: none;
    }

    .icon-only {
      padding: 0;
      inline-size: var(--_h);
    }

    .icon-slot {
      display: contents;
    }

    ::slotted([slot="icon"]) {
      flex: none;
      inline-size: 1.15em;
      block-size: 1.15em;
    }

    .icon-only > slot:not([name]) {
      display: none;
    }

    /* Solid: invert the current tone */
    .variant-solid {
      background: var(--cm-tone-strong);
      background-image: var(--cm-gradient, none);
      color: var(--cm-tone-strong-fg);
      border-color: var(--cm-tone-strong);
    }

    .variant-solid:hover:not(:disabled),
    .variant-solid:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--cm-tone-strong), var(--cm-tone-fg) 14%);
      border-color: color-mix(in srgb, var(--cm-tone-strong), var(--cm-tone-fg) 14%);
    }

    /* Outline: current tone text colour, inverted on press */
    .variant-outline {
      background: transparent;
      color: var(--cm-tone-fg);
      border-color: currentColor;
    }

    .variant-outline:hover:not(:disabled),
    .variant-outline:active:not(:disabled) {
      background: var(--cm-tone-fg);
      color: var(--cm-tone-bg);
      border-color: var(--cm-tone-fg);
    }

    /* Quiet: a typographic action */
    .variant-quiet {
      background: transparent;
      color: var(--cm-tone-fg);
      border-color: transparent;
      padding-inline: var(--cm-space-2);
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 4px;
    }

    .variant-quiet.icon-only {
      padding-inline: 0;
      text-decoration: none;
    }

    .variant-quiet:hover:not(:disabled),
    .variant-quiet:active:not(:disabled) {
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
    }

    /* Accent: the semantic action colour */
    .variant-accent {
      background: var(--cm-action);
      background-image: var(--cm-gradient, none);
      color: var(--cm-action-fg);
      border-color: var(--cm-action);
    }

    .variant-accent:hover:not(:disabled),
    .variant-accent:active:not(:disabled) {
      background-color: var(--cm-action-hover);
      border-color: var(--cm-action-hover);
    }

    .variant-danger {
      background: var(--cm-danger);
      background-image: var(--cm-gradient, none);
      color: var(--cm-danger-fg);
      border-color: var(--cm-danger);
    }

    .variant-danger:hover:not(:disabled),
    .variant-danger:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--cm-danger), var(--cm-ink) 12%);
      border-color: color-mix(in srgb, var(--cm-danger), var(--cm-ink) 12%);
    }

    @media (forced-colors: active) {
      .btn {
        border-color: ButtonText;
      }

      .btn:focus-visible {
        outline-color: Highlight;
      }

      .btn:disabled,
      .btn[aria-disabled="true"] {
        color: GrayText;
        border-color: GrayText;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .btn:active:not(:disabled) {
        transform: none;
      }
    }
  `;

  private onSubmitClick = (event: MouseEvent): void => {
    const form = this.internals?.form;
    if (!form || this.href) return;
    if (this.type === 'submit') {
      event.preventDefault();
      form.requestSubmit();
    } else if (this.type === 'reset') {
      event.preventDefault();
      form.reset();
    }
  };

  private classes(): string {
    return cx('btn', `variant-${this.variant}`, this.iconOnly && 'icon-only');
  }

  override render() {
    const content = html`
      <slot name="icon" class="icon-slot"></slot>
      <slot></slot>
    `;
    const ariaLabel = this.label || undefined;

    if (this.href && !this.disabled) {
      return html`
        <a
          part="base"
          class=${this.classes()}
          href=${this.href}
          target=${ifDefined(this.target || undefined)}
          rel=${ifDefined(this.rel || (this.target === '_blank' ? 'noopener noreferrer' : undefined))}
          download=${ifDefined(this.download || undefined)}
          aria-label=${ifDefined(ariaLabel)}
        >
          ${content}
        </a>
      `;
    }

    return html`
      <button
        part="base"
        class=${this.classes()}
        type="button"
        ?disabled=${this.disabled}
        aria-label=${ifDefined(ariaLabel)}
        @click=${this.onSubmitClick}
      >
        ${content}
      </button>
    `;
  }
}

defineElement('cm-button', CmButton);

declare global {
  interface HTMLElementTagNameMap {
    'cm-button': CmButton;
  }
}
