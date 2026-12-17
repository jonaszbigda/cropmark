import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement } from '../internal/ui.js';

export type AvatarSize = 'sm' | 'md' | 'lg';

function initialsFrom(name: string | null | undefined): string {
  if (!name) return '';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (words.length === 1) {
    return Array.from(words[0]!).slice(0, 2).join('').toUpperCase();
  }
  const first = Array.from(words[0]!)[0] ?? '';
  const last = Array.from(words[words.length - 1]!)[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

/**
 * `<cm-avatar>` — a flat, square identity block.
 *
 * Markup:
 *   <cm-avatar name="Mara Vane" tone="cobalt" size="md"></cm-avatar>
 *   <cm-avatar src="/mara.jpg" alt="Mara Vane" size="lg"></cm-avatar>
 *
 * Without an image (or if it fails to load), it shows the initials derived
 * from `name` or `alt`. It inherits the current tone and accepts --cm-gradient.
 */
export class CmAvatar extends LitElement {
  static properties = {
    src: { type: String, reflect: true },
    alt: { type: String, reflect: true },
    name: { type: String, reflect: true },
    size: { type: String, reflect: true },
    imageFailed: { state: true },
  };

  declare src?: string;
  declare alt?: string;
  declare name?: string;
  declare size: AvatarSize;
  declare imageFailed: boolean;

  constructor() {
    super();
    this.size = 'md';
    this.imageFailed = false;
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_size: 44px;
      --_font: 0.875rem;
      display: inline-block;
      inline-size: var(--cm-avatar-size, var(--_size));
      block-size: var(--cm-avatar-size, var(--_size));
      flex: none;
      vertical-align: middle;
      color: var(--cm-tone-quiet-fg);
    }

    :host([size="sm"]) {
      --_size: 32px;
      --_font: 0.6875rem;
    }

    :host([size="lg"]) {
      --_size: 64px;
      --_font: 1.125rem;
    }

    .base {
      box-sizing: border-box;
      display: grid;
      place-items: center;
      inline-size: 100%;
      block-size: 100%;
      overflow: hidden;
      border-radius: 0;
      background: var(--cm-gradient, none) var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
      font-family: var(--cm-font-sans);
      font-size: var(--_font);
      font-weight: 760;
      line-height: 1;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      user-select: none;
    }

    .image {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
      border-radius: 0;
      filter: none;
    }

    .initials {
      display: inline-grid;
      place-items: center;
      padding: 0 2px;
    }
  `;

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('src')) this.imageFailed = false;
  }

  private get label(): string {
    if (this.alt !== undefined) return this.alt;
    return this.name ?? '';
  }

  private get initials(): string {
    return initialsFrom(this.alt || this.name);
  }

  private onImageError = (): void => {
    this.imageFailed = true;
  };

  override render() {
    const label = this.label;
    const showImage = Boolean(this.src) && !this.imageFailed;
    return html`
      <div
        part="base"
        class="base"
        role=${label ? 'img' : 'presentation'}
        aria-label=${ifDefined(label || undefined)}
        aria-hidden=${label ? ifDefined(undefined) : 'true'}
      >
        ${showImage
          ? html`<img part="image" class="image" src=${this.src!} alt="" draggable="false" @error=${this.onImageError} />`
          : html`<span part="initials" class="initials">${this.initials}</span>`}
      </div>
    `;
  }
}

defineElement('cm-avatar', CmAvatar);

declare global {
  interface HTMLElementTagNameMap {
    'cm-avatar': CmAvatar;
  }
}
