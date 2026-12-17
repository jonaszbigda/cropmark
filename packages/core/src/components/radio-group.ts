import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, icon, nextId } from '../internal/ui.js';

/**
 * `<cm-radio>` — one square radio option, used inside `<cm-radio-group>`.
 */
export class CmRadio extends LitElement {
  static properties = {
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    hint: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    checked: { type: Boolean, reflect: true },
    focusable: { state: true },
    groupDisabled: { state: true },
  };

  declare value: string;
  declare label?: string;
  declare hint?: string;
  declare disabled: boolean;
  declare checked: boolean;
  declare focusable: boolean;
  declare groupDisabled: boolean;

  constructor() {
    super();
    this.value = '';
    this.disabled = false;
    this.checked = false;
    this.focusable = false;
    this.groupDisabled = false;
  }

  static styles = css`
    :host {
      display: block;
      max-width: 100%;
      color: var(--cm-tone-fg);
    }

    .wrap {
      display: inline-flex;
      align-items: flex-start;
      gap: 10px;
      min-block-size: 24px;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }

    .control-wrap {
      position: relative;
      flex: none;
      inline-size: 24px;
      block-size: 24px;
    }

    .control {
      box-sizing: border-box;
      display: block;
      inline-size: 24px;
      block-size: 24px;
      margin: 0;
      border: var(--cm-border) solid currentColor;
      border-radius: 0;
      background: transparent;
      cursor: pointer;
      appearance: none;
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
    }

    .control:hover:not(:disabled) {
      background: color-mix(in srgb, var(--cm-tone-bg), var(--cm-tone-fg) 8%);
    }

    .control:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .glyph {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      color: currentColor;
      pointer-events: none;
      opacity: 0;
    }

    .control:checked + .glyph {
      opacity: 1;
    }

    .dot {
      inline-size: 12px;
      block-size: 12px;
      background: currentColor;
    }

    .copy {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
      padding-block-start: 1px;
    }

    .label {
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 550;
      line-height: 1.35;
    }

    .hint {
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      line-height: 1.35;
    }

    .wrap.is-disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .wrap.is-disabled .control {
      cursor: not-allowed;
    }
  `;

  focusControl(): void {
    this.shadowRoot?.querySelector<HTMLInputElement>('input')?.focus();
  }

  private onChange = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    event.stopPropagation();
    this.checked = input.checked;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  override render() {
    const disabled = this.disabled || this.groupDisabled;
    return html`
      <label part="base" class="wrap ${disabled ? 'is-disabled' : ''}">
        <span class="control-wrap">
          <input
            part="control"
            class="control"
            type="radio"
            value=${ifDefined(this.value || undefined)}
            .checked=${this.checked}
            tabindex=${this.focusable && !disabled ? 0 : -1}
            ?disabled=${disabled}
            aria-describedby=${ifDefined(this.hint ? 'hint' : undefined)}
            @change=${this.onChange}
          />
          <span class="glyph" aria-hidden="true"><span class="dot"></span></span>
        </span>
        <span class="copy">
          <span class="label"><slot>${this.label ?? ''}</slot></span>
          ${this.hint ? html`<span part="hint" id="hint" class="hint">${this.hint}</span>` : ''}
        </span>
      </label>
    `;
  }
}

/**
 * `<cm-radio-group>` — a form-associated radio group.
 *
 * Markup:
 *   <cm-radio-group label="Ticket type" name="ticket" value="standard">
 *     <cm-radio value="standard" label="Standard"></cm-radio>
 *     <cm-radio value="vip" label="VIP"></cm-radio>
 *   </cm-radio-group>
 */
export class CmRadioGroup extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
  };

  declare name: string;
  declare value: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare disabled: boolean;
  declare required: boolean;

  private internals?: ElementInternals;
  private readonly labelId = nextId('cm-radio-group');
  private defaultValue = '';
  private initialized = false;

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.ariaLabel = null;
    this.disabled = false;
    this.required = false;
    if (typeof this.attachInternals === 'function') {
      this.internals = this.attachInternals();
    }
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .field {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .label {
      display: flex;
      align-items: baseline;
      gap: var(--cm-space-1);
      margin-block-end: 8px;
      font-family: var(--cm-font-sans);
      font-size: 0.71875rem;
      font-weight: 650;
      line-height: 1.3;
      letter-spacing: 0.065em;
      text-transform: uppercase;
    }

    .req {
      color: var(--cm-tone-muted);
    }

    .group {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }

    ::slotted(cm-radio) {
      display: block;
    }

    .hint,
    .error {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      margin: 8px 0 0;
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      line-height: 1.35;
    }

    .hint {
      color: var(--cm-tone-muted);
    }

    .error {
      color: var(--cm-tone-fg);
      font-weight: 600;
    }

    .error-icon {
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 17px;
      block-size: 17px;
      margin-block-start: 0.5px;
      background: var(--cm-danger);
      color: var(--cm-ink);
      font-size: 17px;
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.initialized) this.defaultValue = this.value;
    this.addEventListener('change', this.onChildChange);
    this.addEventListener('keydown', this.onKeydown);
    this.syncFormValue();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('change', this.onChildChange);
    this.removeEventListener('keydown', this.onKeydown);
  }

  protected override firstUpdated(): void {
    this.syncRadios(true);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('disabled')) {
      this.syncRadios();
    }
    if (changed.has('value') || changed.has('error') || changed.has('required') || changed.has('disabled')) {
      this.syncFormValue();
      this.validate();
    }
  }

  private get radios(): CmRadio[] {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot');
    return (slot?.assignedElements({ flatten: true }) ?? []).filter(
      (element): element is CmRadio => element.tagName === 'CM-RADIO',
    );
  }

  private syncRadios(initial = false): void {
    const radios = this.radios;
    if (!this.initialized || initial) {
      this.initialized = true;
      if (!this.value) {
        const preselected = radios.find((radio) => radio.checked);
        if (preselected) this.value = preselected.value;
      }
      this.defaultValue = this.value;
      if (!radios.length) return;
    }
    const enabled = radios.filter((radio) => !radio.disabled && !this.disabled);
    const selected = enabled.find((radio) => radio.value === this.value);
    const tabStop = selected ?? enabled[0];
    for (const radio of radios) {
      radio.checked = radio.value === this.value;
      radio.groupDisabled = this.disabled;
      radio.focusable = radio === tabStop;
    }
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled ? null : this.value);
  }

  private validate(): boolean {
    if (!this.internals) return true;
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error);
      valid = false;
    } else if (this.required) {
      const hasValue = !!this.value && this.radios.some((radio) => radio.value === this.value && !radio.disabled);
      if (!hasValue) {
        this.internals.setValidity({ valueMissing: true }, 'Please select an option.');
        valid = false;
      } else {
        this.internals.setValidity({});
      }
    } else {
      this.internals.setValidity({});
    }
    return valid;
  }

  checkValidity(): boolean {
    this.validate();
    return this.internals?.checkValidity() ?? true;
  }

  reportValidity(): boolean {
    this.validate();
    return this.internals?.reportValidity() ?? true;
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this.syncRadios();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private selectRadio(radio: CmRadio, emitEvents: boolean): void {
    const changed = this.value !== radio.value;
    this.value = radio.value;
    this.syncRadios();
    this.syncFormValue();
    this.validate();
    if (emitEvents && changed) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private onChildChange = (event: Event): void => {
    if (event.target === this) return;
    const path = event.composedPath();
    const radio = this.radios.find((candidate) => path.includes(candidate));
    if (!radio) return;
    event.stopPropagation();
    if (radio.disabled || this.disabled) return;
    this.selectRadio(radio, true);
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const radios = this.radios;
    const path = event.composedPath();
    const current = radios.find((radio) => path.includes(radio));
    if (!current) return;
    const enabled = radios.filter((radio) => !radio.disabled);
    if (!enabled.length) return;
    const currentPos = enabled.indexOf(current);
    let next: CmRadio | undefined;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = enabled[currentPos < 0 ? 0 : (currentPos + 1) % enabled.length];
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = enabled[currentPos < 0 ? enabled.length - 1 : (currentPos - 1 + enabled.length) % enabled.length];
        break;
      case 'Home':
        next = enabled[0];
        break;
      case 'End':
        next = enabled[enabled.length - 1];
        break;
      default:
        return;
    }
    event.preventDefault();
    if (!next) return;
    this.selectRadio(next, true);
    next.focusControl();
  };

  private onSlotChange = (): void => {
    this.syncRadios(!this.initialized);
  };

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const hasLabel = Boolean(this.label);
    return html`
      <div part="field" class="field">
        ${hasLabel
          ? html`<span part="label" class="label" id=${this.labelId}>
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </span>`
          : ''}
        <div
          part="group"
          class="group"
          role="radiogroup"
          aria-labelledby=${ifDefined(hasLabel ? this.labelId : undefined)}
          aria-label=${ifDefined(!hasLabel ? this.ariaLabel || undefined : undefined)}
          aria-describedby=${ifDefined(describedBy)}
          aria-invalid=${this.error ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : 'false'}
        >
          <slot @slotchange=${this.onSlotChange}></slot>
        </div>
        ${this.error
          ? html`<p part="error" id="error" class="error" role="alert">
              <span class="error-icon" aria-hidden="true">${icon('alert', 2.25)}</span>
              <span>${this.error}</span>
            </p>`
          : this.hint
            ? html`<p part="hint" id="hint" class="hint">${this.hint}</p>`
            : ''}
      </div>
    `;
  }
}

defineElement('cm-radio', CmRadio);
defineElement('cm-radio-group', CmRadioGroup);

declare global {
  interface HTMLElementTagNameMap {
    'cm-radio': CmRadio;
    'cm-radio-group': CmRadioGroup;
  }
}
