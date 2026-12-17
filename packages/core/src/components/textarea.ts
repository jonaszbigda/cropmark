import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, icon } from '../internal/ui.js';

/**
 * `<cm-textarea>` — a form-associated multiline text field.
 * Mirrors `<cm-input>`: label, hint, error and native form behaviour.
 */
export class CmTextarea extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    placeholder: { type: String, reflect: true },
    autocomplete: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, attribute: 'readonly', reflect: true },
    minLength: { type: Number, attribute: 'minlength', reflect: true },
    maxLength: { type: Number, attribute: 'maxlength', reflect: true },
    rows: { type: Number, reflect: true },
  };

  declare name: string;
  declare value: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare placeholder?: string;
  declare autocomplete?: string;
  declare disabled: boolean;
  declare required: boolean;
  declare readOnly: boolean;
  declare minLength?: number;
  declare maxLength?: number;
  declare rows: number;

  private internals?: ElementInternals;
  private defaultValue = '';

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.ariaLabel = null;
    this.disabled = false;
    this.required = false;
    this.readOnly = false;
    this.rows = 4;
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
      display: block;
      inline-size: 100%;
      min-block-size: 112px;
      margin: 0;
      padding: 11px 14px;
      border: var(--cm-border) solid var(--cm-tone-fg);
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 500;
      line-height: 1.45;
      resize: vertical;
      appearance: none;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease);
    }

    .control::placeholder {
      color: var(--cm-tone-muted);
      opacity: 1;
    }

    .control:hover:not(:disabled) {
      background: color-mix(in srgb, var(--cm-tone-bg), var(--cm-tone-fg) 5%);
    }

    .control:focus {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
      background: var(--cm-tone-bg);
    }

    .control.has-error {
      border-color: var(--cm-danger);
    }

    .control:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      resize: none;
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
    this.defaultValue = this.value;
    this.syncFormValue();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value')) {
      const control = this.shadowRoot?.querySelector('textarea');
      if (control && control.value !== this.value) control.value = this.value;
    }
    if (changed.has('value') || changed.has('error') || changed.has('required') || changed.has('disabled')) {
      this.syncFormValue();
      this.validate();
    }
  }

  private get control(): HTMLTextAreaElement | null {
    return this.shadowRoot?.querySelector('textarea') ?? null;
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled ? null : this.value);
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
    this.value = this.defaultValue;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private onInput = (event: Event): void => {
    const control = event.target as HTMLTextAreaElement;
    event.stopPropagation();
    this.value = control.value;
    this.validate();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  };

  private onChange = (event: Event): void => {
    const control = event.target as HTMLTextAreaElement;
    event.stopPropagation();
    this.value = control.value;
    this.validate();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;

    return html`
      <div part="field" class="field">
        ${this.label
          ? html`<label part="label" class="label" for="control">
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </label>`
          : ''}
        <textarea
          id="control"
          part="control"
          class="control ${this.error ? 'has-error' : ''}"
          name=${ifDefined(this.name || undefined)}
          .value=${this.value}
          rows=${this.rows}
          placeholder=${ifDefined(this.placeholder || undefined)}
          autocomplete=${ifDefined(this.autocomplete || undefined)}
          minlength=${ifDefined(this.minLength)}
          maxlength=${ifDefined(this.maxLength)}
          aria-label=${ifDefined(this.ariaLabel || undefined)}
          aria-invalid=${this.error ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          ?disabled=${this.disabled}
          ?required=${this.required}
          ?readonly=${this.readOnly}
          @input=${this.onInput}
          @change=${this.onChange}
        ></textarea>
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

defineElement('cm-textarea', CmTextarea);

declare global {
  interface HTMLElementTagNameMap {
    'cm-textarea': CmTextarea;
  }
}
