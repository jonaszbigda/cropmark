import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, emit, type Size } from '../internal/ui.js';

/**
 * `<cm-segmented>` — a flat segmented control or toggle group.
 *
 * Markup:
 *   <cm-segmented label="View" name="view" value="grid">
 *     <button slot="segment" type="button" data-value="grid">Grid</button>
 *     <button slot="segment" type="button" data-value="list">List</button>
 *   </cm-segmented>
 *
 * Single-select behaves like a radio group with a roving tabindex. Add
 * `multiple` for independent toggle buttons; `value` is then a comma-separated
 * list of selected values.
 */
export class CmSegmented extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    size: { type: String, reflect: true },
    multiple: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare name: string;
  declare value: string;
  declare label?: string;
  declare size: Size;
  declare multiple: boolean;
  declare disabled: boolean;

  private internals?: ElementInternals;
  private defaultValue = '';
  private initialized = false;

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.size = 'md';
    this.multiple = false;
    this.disabled = false;
    if (typeof this.attachInternals === 'function') {
      this.internals = this.attachInternals();
    }
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_h: 44px;
      --_pad: 14px;
      --_fs: 0.8125rem;
      display: inline-block;
      vertical-align: middle;
      max-inline-size: 100%;
      color: var(--cm-tone-fg);
    }

    :host([size="sm"]) {
      --_h: 36px;
      --_pad: 11px;
      --_fs: 0.75rem;
    }

    :host([size="lg"]) {
      --_h: 52px;
      --_pad: 20px;
      --_fs: 0.9rem;
    }

    .base {
      display: inline-flex;
      flex-wrap: wrap;
      gap: var(--cm-gutter);
      max-inline-size: 100%;
    }

    ::slotted([slot="segment"]) {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--cm-space-2);
      min-block-size: var(--_h);
      margin: 0;
      padding: 0 var(--_pad);
      border: 0;
      border-radius: 0;
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
      font-family: var(--cm-font-sans);
      font-size: var(--_fs);
      font-weight: 680;
      line-height: 1;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
    }

    ::slotted([slot="segment"]:hover:not(:disabled):not([aria-disabled="true"])) {
      background: color-mix(in srgb, var(--cm-tone-quiet), var(--cm-tone-fg) 10%);
    }

    ::slotted([slot="segment"][aria-checked="true"]),
    ::slotted([slot="segment"][aria-pressed="true"]) {
      background-color: var(--cm-tone-strong);
      background-image: var(--cm-gradient, none);
      color: var(--cm-tone-strong-fg);
    }

    ::slotted([slot="segment"]:focus-visible) {
      position: relative;
      z-index: 1;
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    ::slotted([slot="segment"]:disabled),
    ::slotted([slot="segment"][aria-disabled="true"]) {
      opacity: 0.42;
      cursor: not-allowed;
    }

    :host([disabled]) ::slotted([slot="segment"]) {
      opacity: 0.42;
      cursor: not-allowed;
    }

    @media (forced-colors: active) {
      ::slotted([slot="segment"]) {
        border: 1px solid ButtonText;
      }

      ::slotted([slot="segment"][aria-checked="true"]),
      ::slotted([slot="segment"][aria-pressed="true"]) {
        outline: 2px solid Highlight;
        outline-offset: -4px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      ::slotted([slot="segment"]) {
        transition: none;
      }
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.initialized) this.defaultValue = this.value;
    this.syncFormValue();
  }

  protected override firstUpdated(): void {
    this.sync();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('multiple') || changed.has('disabled')) {
      this.sync();
      this.syncFormValue();
    }
  }

  private get segments(): HTMLElement[] {
    return (this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="segment"]')?.assignedElements({ flatten: true }) ??
      []) as HTMLElement[];
  }

  private valueOf(element: HTMLElement, index: number): string {
    return element.dataset.value || element.getAttribute('value') || `segment-${index + 1}`;
  }

  private isDisabled(element: HTMLElement): boolean {
    return element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';
  }

  private selectedValues(): string[] {
    const segments = this.segments;
    const wanted = this.multiple
      ? this.value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : this.value
        ? [this.value]
        : [];
    return segments
      .map((segment, index) => this.valueOf(segment, index))
      .filter((value) => wanted.includes(value));
  }

  private sync(): void {
    const segments = this.segments;
    if (!segments.length) return;
    const values = segments.map((segment, index) => this.valueOf(segment, index));
    const enabled = segments
      .map((segment, index) => ({ segment, value: values[index]! }))
      .filter(({ segment }) => !this.isDisabled(segment))
      .map(({ value }) => value);

    if (this.multiple) {
      const wanted = this.value
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item && values.includes(item));
      const normalized = values.filter((value) => wanted.includes(value)).join(',');
      if (normalized !== this.value) this.value = normalized;
    } else {
      const wanted = enabled.includes(this.value) ? this.value : (enabled[0] ?? '');
      if (wanted !== this.value) this.value = wanted;
    }

    this.applyState();
  }

  private applyState(): void {
    const segments = this.segments;
    if (!segments.length) return;
    const selected = this.selectedValues();
    const enabled = segments.filter((segment) => !this.isDisabled(segment) && !this.disabled);
    const focusTarget = this.multiple
      ? undefined
      : (segments.find((segment, index) => !this.isDisabled(segment) && this.valueOf(segment, index) === selected[0]) ??
        enabled[0]);

    segments.forEach((segment, index) => {
      const value = this.valueOf(segment, index);
      const isSelected = selected.includes(value);
      const disabled = this.isDisabled(segment) || this.disabled;

      if (this.multiple) {
        segment.setAttribute('role', 'button');
        segment.setAttribute('aria-pressed', String(isSelected));
        segment.removeAttribute('aria-checked');
        segment.setAttribute('tabindex', disabled ? '-1' : '0');
      } else {
        segment.setAttribute('role', 'radio');
        segment.setAttribute('aria-checked', String(isSelected));
        segment.removeAttribute('aria-pressed');
        segment.setAttribute('tabindex', !disabled && segment === focusTarget ? '0' : '-1');
      }
    });
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled || !this.value ? null : this.value);
  }

  private selectValues(next: string[], emitEvents: boolean): void {
    const segments = this.segments;
    const order = segments.map((segment, index) => this.valueOf(segment, index));
    const normalized = this.multiple
      ? order
          .filter((value) => next.includes(value))
          .join(',')
      : (next[0] ?? '');
    const changed = normalized !== this.value;
    this.value = normalized;
    this.sync();
    this.syncFormValue();
    if (emitEvents && changed) {
      const detail = { value: this.value, values: this.selectedValues() };
      emit(this, 'cm-segment-change', detail);
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private focusSegment(value: string): void {
    const segment = this.segments.find((item, index) => this.valueOf(item, index) === value);
    segment?.focus();
  }

  private onClick = (event: MouseEvent): void => {
    if (this.disabled) return;
    const path = event.composedPath();
    const clicked = this.segments.find((segment) => path.includes(segment));
    if (!clicked || this.isDisabled(clicked)) return;
    event.preventDefault();
    const value = this.valueOf(clicked, this.segments.indexOf(clicked));
    if (this.multiple) {
      const current = this.selectedValues();
      const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
      this.selectValues(next, true);
    } else {
      if (value === this.value) return;
      this.selectValues([value], true);
    }
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const segments = this.segments;
    const path = event.composedPath();
    const current = segments.find((segment) => path.includes(segment));
    if (!current) return;
    const enabled = segments.filter((segment) => !this.isDisabled(segment));
    if (!enabled.length) return;
    const pos = enabled.indexOf(current);

    let nextPos: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextPos = pos < 0 ? 0 : (pos + 1) % enabled.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextPos = pos < 0 ? enabled.length - 1 : (pos - 1 + enabled.length) % enabled.length;
        break;
      case 'Home':
        nextPos = 0;
        break;
      case 'End':
        nextPos = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const next = enabled[nextPos]!;
    const nextValue = this.valueOf(next, segments.indexOf(next));
    if (this.multiple) {
      next.focus();
    } else {
      this.selectValues([nextValue], true);
      this.focusSegment(nextValue);
    }
  };

  private onSlotChange = (): void => {
    if (!this.initialized) {
      this.initialized = true;
      this.defaultValue = this.value;
    }
    this.sync();
  };

  checkValidity(): boolean {
    return this.internals?.checkValidity() ?? true;
  }

  reportValidity(): boolean {
    return this.internals?.reportValidity() ?? true;
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this.sync();
    this.syncFormValue();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  override render() {
    return html`
      <div
        part="base"
        class="base"
        role=${this.multiple ? 'group' : 'radiogroup'}
        aria-label=${ifDefined(this.label || undefined)}
        aria-disabled=${ifDefined(this.disabled ? 'true' : undefined)}
        @click=${this.onClick}
        @keydown=${this.onKeydown}
      >
        <slot name="segment" @slotchange=${this.onSlotChange}></slot>
      </div>
    `;
  }
}

defineElement('cm-segmented', CmSegmented);

declare global {
  interface HTMLElementTagNameMap {
    'cm-segmented': CmSegmented;
  }
}
