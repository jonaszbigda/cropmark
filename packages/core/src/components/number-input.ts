import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, icon, nextId } from '../internal/ui.js';

/**
 * `<cm-number-input>` — a form-associated numeric field with square step buttons.
 *
 * Markup:
 *   <cm-number-input label="Ticket limit" name="limit" value="4" min="1" max="10" step="1"></cm-number-input>
 *
 * The inner field is a native `<input type="number">`; the minus and plus
 * buttons are native buttons that clamp to min / max.
 */
export class CmNumberInput extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: Number, reflect: true },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    step: { type: Number, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    placeholder: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, attribute: 'readonly', reflect: true },
  };

  declare name: string;
  declare value: number | null;
  declare min?: number;
  declare max?: number;
  declare step: number;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare placeholder?: string;
  declare disabled: boolean;
  declare required: boolean;
  declare readOnly: boolean;

  private internals?: ElementInternals;
  private readonly inputId = nextId('cm-number-input');
  private defaultValue: number | null = null;
  private initialized = false;

  constructor() {
    super();
    this.name = '';
    this.value = null;
    this.step = 1;
    this.ariaLabel = null;
    this.disabled = false;
    this.required = false;
    this.readOnly = false;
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
      margin-block-end: 6px;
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

    .control {
      box-sizing: border-box;
      display: flex;
      align-items: stretch;
      inline-size: 100%;
      min-block-size: var(--cm-control-height);
      border: var(--cm-border) solid var(--cm-tone-fg);
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease);
    }

    .control:hover:not(.is-disabled) {
      background: color-mix(in srgb, var(--cm-tone-bg), var(--cm-tone-fg) 5%);
    }

    .control:focus-within {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
      background: var(--cm-tone-bg);
    }

    .control.has-error {
      border-color: var(--cm-danger);
    }

    .control.has-error .step-btn {
      border-color: var(--cm-danger);
    }

    .control.is-disabled {
      opacity: 0.45;
    }

    .step-btn {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 44px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 16px;
      cursor: pointer;
      appearance: none;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
      -webkit-tap-highlight-color: transparent;
    }

    .step-btn[data-step="down"] {
      border-inline-end: var(--cm-border) solid var(--cm-tone-fg);
    }

    .step-btn[data-step="up"] {
      border-inline-start: var(--cm-border) solid var(--cm-tone-fg);
    }

    .step-btn:hover:not(:disabled),
    .step-btn:focus-visible:not(:disabled) {
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
    }

    .step-btn:focus-visible {
      outline: none;
    }

    .step-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .input {
      box-sizing: border-box;
      flex: 1 1 auto;
      inline-size: 100%;
      min-inline-size: 0;
      min-block-size: 0;
      margin: 0;
      padding: 0 10px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 600;
      line-height: 1.2;
      text-align: center;
      font-variant-numeric: tabular-nums;
      appearance: textfield;
      -moz-appearance: textfield;
    }

    .input::placeholder {
      color: var(--cm-tone-muted);
      opacity: 1;
    }

    .input:focus {
      outline: none;
    }

    .input::-webkit-inner-spin-button,
    .input::-webkit-outer-spin-button {
      margin: 0;
      appearance: none;
    }

    .hint,
    .error {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      margin: 7px 0 0;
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
    this.syncFormValue();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('error') || changed.has('required') || changed.has('disabled')) {
      this.syncFormValue();
      this.validate();
    }
  }

  private get input(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]') ?? null;
  }

  private get stepValue(): number {
    const step = Number(this.step);
    return Number.isFinite(step) && step > 0 ? step : 1;
  }

  private get minValue(): number | null {
    const value = Number(this.min);
    return this.min !== undefined && this.min !== null && Number.isFinite(value) ? value : null;
  }

  private get maxValue(): number | null {
    const value = Number(this.max);
    return this.max !== undefined && this.max !== null && Number.isFinite(value) ? value : null;
  }

  private displayValue(): string {
    return this.value === null || this.value === undefined || !Number.isFinite(this.value) ? '' : String(this.value);
  }

  private syncFormValue(): void {
    const value = this.displayValue();
    this.internals?.setFormValue(this.disabled ? null : value);
  }

  private validate(): boolean {
    const anchor = this.input ?? undefined;
    if (!this.internals) return true;
    const min = this.minValue;
    const max = this.maxValue;
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
      valid = false;
    } else if (this.required && this.value === null) {
      this.internals.setValidity({ valueMissing: true }, 'Please enter a value.', anchor);
      valid = false;
    } else if (this.value !== null && min !== null && this.value < min) {
      this.internals.setValidity({ rangeUnderflow: true }, `Value must be at least ${min}.`, anchor);
      valid = false;
    } else if (this.value !== null && max !== null && this.value > max) {
      this.internals.setValidity({ rangeOverflow: true }, `Value must be at most ${max}.`, anchor);
      valid = false;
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
    const input = this.input;
    if (input) input.value = this.displayValue();
    this.validate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') {
      if (state.trim() === '') this.value = null;
      else {
        const parsed = Number(state);
        this.value = Number.isFinite(parsed) ? parsed : null;
      }
    }
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private canStep(delta: number): boolean {
    if (this.disabled || this.readOnly) return false;
    if (this.value === null) return true;
    if (delta < 0) {
      const min = this.minValue;
      return min === null || this.value > min;
    }
    const max = this.maxValue;
    return max === null || this.value < max;
  }

  private applyStep(delta: number): void {
    if (!this.canStep(delta)) return;
    const min = this.minValue;
    const max = this.maxValue;
    const base =
      this.value === null
        ? delta > 0
          ? (min ?? 0)
          : (max ?? min ?? 0)
        : this.value + delta * this.stepValue;
    const next = clamp(base, min ?? Number.NEGATIVE_INFINITY, max ?? Number.POSITIVE_INFINITY);
    const rounded = Number(next.toFixed(10));
    const changed = this.value !== rounded;
    this.value = rounded;
    this.syncFormValue();
    this.validate();
    const input = this.input;
    if (input) input.value = this.displayValue();
    if (changed) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  stepUp(): void {
    this.applyStep(1);
  }

  stepDown(): void {
    this.applyStep(-1);
  }

  private onInput = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    if (input.value.trim() === '') {
      this.value = null;
    } else {
      const parsed = Number(input.value);
      this.value = Number.isFinite(parsed) ? parsed : null;
    }
    this.syncFormValue();
    this.validate();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  };

  private onChange = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    if (input.value.trim() !== '') {
      const parsed = Number(input.value);
      if (Number.isFinite(parsed)) this.value = parsed;
    }
    input.value = this.displayValue();
    this.syncFormValue();
    this.validate();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const disabled = this.disabled;
    const locked = disabled || this.readOnly;
    const decrementDisabled = locked || !this.canStep(-1);
    const incrementDisabled = locked || !this.canStep(1);
    const min = this.minValue;
    const max = this.maxValue;

    return html`
      <div part="field" class="field">
        ${this.label
          ? html`<label part="label" class="label" for=${this.inputId}>
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </label>`
          : ''}
        <div
          part="control"
          class="control ${this.error ? 'has-error' : ''} ${disabled ? 'is-disabled' : ''}"
        >
          <button
            part="decrement"
            class="step-btn"
            type="button"
            data-step="down"
            aria-label=${`Decrease${this.label ? ` ${this.label}` : ' value'}`}
            ?disabled=${decrementDisabled}
            @click=${() => this.applyStep(-1)}
          >
            ${icon('minus', 2.4)}
          </button>
          <input
            id=${this.inputId}
            part="input"
            class="input"
            type="number"
            inputmode="decimal"
            autocomplete="off"
            aria-label=${ifDefined(this.ariaLabel || undefined)}
            aria-invalid=${this.error ? 'true' : 'false'}
            aria-describedby=${ifDefined(describedBy)}
            placeholder=${ifDefined(this.placeholder || undefined)}
            min=${ifDefined(min !== null ? String(min) : undefined)}
            max=${ifDefined(max !== null ? String(max) : undefined)}
            step=${String(this.stepValue)}
            .value=${this.displayValue()}
            ?disabled=${disabled}
            ?readonly=${this.readOnly}
            ?required=${this.required}
            @input=${this.onInput}
            @change=${this.onChange}
          />
          <button
            part="increment"
            class="step-btn"
            type="button"
            data-step="up"
            aria-label=${`Increase${this.label ? ` ${this.label}` : ' value'}`}
            ?disabled=${incrementDisabled}
            @click=${() => this.applyStep(1)}
          >
            ${icon('plus', 2.4)}
          </button>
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

defineElement('cm-number-input', CmNumberInput);

declare global {
  interface HTMLElementTagNameMap {
    'cm-number-input': CmNumberInput;
  }
}
