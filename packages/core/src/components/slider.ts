import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, icon } from '../internal/ui.js';

/**
 * `<cm-slider>` — a form-associated range control with a square track and thumb.
 *
 * Markup:
 *   <cm-slider label="Capacity" name="capacity" value="68" suffix="%"></cm-slider>
 */
export class CmSlider extends LitElement {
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
    suffix: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare name: string;
  declare value: number;
  declare min: number;
  declare max: number;
  declare step: number;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare suffix: string;
  declare disabled: boolean;

  private internals?: ElementInternals;
  private defaultValue = 0;

  constructor() {
    super();
    this.name = '';
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.ariaLabel = null;
    this.suffix = '';
    this.disabled = false;
    if (typeof this.attachInternals === 'function') {
      this.internals = this.attachInternals();
    }
  }

  static styles = css`
    :host {
      --cm-gradient: initial;
      --_fill: var(--cm-tone-fg);
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .field {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: var(--cm-space-2);
      margin-block-end: 8px;
    }

    .label {
      display: flex;
      align-items: baseline;
      gap: var(--cm-space-1);
      font-family: var(--cm-font-sans);
      font-size: 0.71875rem;
      font-weight: 650;
      line-height: 1.3;
      letter-spacing: 0.065em;
      text-transform: uppercase;
    }

    .value {
      margin-inline-start: auto;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      font-weight: 680;
      line-height: 1.3;
      letter-spacing: 0.02em;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .control {
      --_pct: 0%;
      box-sizing: border-box;
      display: block;
      inline-size: 100%;
      block-size: 28px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
    }

    .control.has-error {
      --_fill: var(--cm-danger);
    }

    .control:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .control:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .control::-webkit-slider-runnable-track {
      block-size: 6px;
      border-radius: 0;
      background: linear-gradient(
        to right,
        var(--_fill) 0%,
        var(--_fill) var(--_pct),
        var(--cm-tone-quiet) var(--_pct),
        var(--cm-tone-quiet) 100%
      );
    }

    .control::-webkit-slider-thumb {
      box-sizing: border-box;
      inline-size: 20px;
      block-size: 20px;
      margin-block-start: -7px;
      border: var(--cm-border) solid var(--cm-tone-bg);
      border-radius: 0;
      background: var(--cm-tone-fg);
      cursor: pointer;
      appearance: none;
    }

    .control::-moz-range-track {
      block-size: 6px;
      border-radius: 0;
      background: var(--cm-tone-quiet);
    }

    .control::-moz-range-progress {
      block-size: 6px;
      border-radius: 0;
      background: var(--_fill);
    }

    .control::-moz-range-thumb {
      box-sizing: border-box;
      inline-size: 20px;
      block-size: 20px;
      border: var(--cm-border) solid var(--cm-tone-bg);
      border-radius: 0;
      background: var(--cm-tone-fg);
      cursor: pointer;
    }

    .control:disabled::-webkit-slider-thumb,
    .control:disabled::-moz-range-thumb {
      cursor: not-allowed;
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
    this.defaultValue = this.clampToRange(this.value);
    this.syncFormValue();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('min') || changed.has('max') || changed.has('step')) {
      const clamped = this.clampToRange(this.value);
      if (clamped !== this.value) this.value = clamped;
    }
    if (changed.has('value') || changed.has('error') || changed.has('disabled') || changed.has('min') || changed.has('max')) {
      this.syncFormValue();
      this.validate();
    }
  }

  private bounds(): { min: number; max: number; step: number } {
    const min = Number.isFinite(Number(this.min)) ? Number(this.min) : 0;
    const rawMax = Number.isFinite(Number(this.max)) ? Number(this.max) : 100;
    const max = rawMax >= min ? rawMax : min;
    const rawStep = Number(this.step);
    const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1;
    return { min, max, step };
  }

  private clampToRange(value: number): number {
    const { min, max } = this.bounds();
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return min;
    return Math.min(Math.max(numeric, min), max);
  }

  private get control(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector('input') ?? null;
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled ? null : String(this.clampToRange(this.value)));
  }

  private validate(): boolean {
    const control = this.control;
    if (!control || !this.internals) return true;
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, control);
      valid = false;
    } else if (!control.validity.valid) {
      this.internals.setValidity(control.validity as ValidityStateFlags, control.validationMessage, control);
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
    this.value = this.clampToRange(this.defaultValue);
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = this.clampToRange(Number(state));
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private onInput = (event: Event): void => {
    const control = event.target as HTMLInputElement;
    event.stopPropagation();
    this.value = Number(control.value);
    this.validate();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  };

  private onChange = (event: Event): void => {
    const control = event.target as HTMLInputElement;
    event.stopPropagation();
    this.value = Number(control.value);
    this.validate();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  override render() {
    const { min, max, step } = this.bounds();
    const value = this.clampToRange(this.value);
    const range = max - min;
    const pct = range > 0 ? Math.min(100, Math.max(0, ((value - min) / range) * 100)) : 0;
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;

    return html`
      <div part="field" class="field">
        <div class="head">
          ${this.label
            ? html`<label part="label" class="label" for="control">${this.label}</label>`
            : ''}
          <span part="value" class="value" aria-hidden="true">${value}${this.suffix}</span>
        </div>
        <input
          id="control"
          part="control"
          class="control ${this.error ? 'has-error' : ''}"
          type="range"
          name=${ifDefined(this.name || undefined)}
          min=${min}
          max=${max}
          step=${step}
          .value=${String(value)}
          style="--_pct: ${pct}%;"
          aria-label=${ifDefined(this.ariaLabel || undefined)}
          aria-invalid=${this.error ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          ?disabled=${this.disabled}
          @input=${this.onInput}
          @change=${this.onChange}
        />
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

defineElement('cm-slider', CmSlider);

declare global {
  interface HTMLElementTagNameMap {
    'cm-slider': CmSlider;
  }
}
