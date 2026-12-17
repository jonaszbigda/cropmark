import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, icon } from '../internal/ui.js';

/**
 * `<cm-checkbox>` — a form-associated square checkbox.
 * Label comes from the default slot or the `label` attribute.
 */
export class CmCheckbox extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: String, reflect: true },
    checked: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    label: { type: String, reflect: true },
    hint: { type: String, reflect: true },
  };

  declare name: string;
  declare value: string;
  declare checked: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare label?: string;
  declare hint?: string;

  private internals?: ElementInternals;
  private defaultChecked = false;
  private initialized = false;

  constructor() {
    super();
    this.name = '';
    this.value = 'on';
    this.checked = false;
    this.disabled = false;
    this.required = false;
    if (typeof this.attachInternals === 'function') {
      this.internals = this.attachInternals();
    }
  }

  static styles = css`
    :host {
      display: inline-block;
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

    .control:checked {
      background: currentColor;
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
      color: var(--cm-tone-bg);
      font-size: 17px;
      opacity: 0;
      pointer-events: none;
    }

    .control:checked + .glyph {
      opacity: 1;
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

    :host([disabled]) .wrap {
      opacity: 0.45;
      cursor: not-allowed;
    }

    :host([disabled]) .control {
      cursor: not-allowed;
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.initialized) {
      this.initialized = true;
      this.defaultChecked = this.checked;
    }
    this.syncFormValue();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('checked') || changed.has('value') || changed.has('disabled') || changed.has('required')) {
      this.syncFormValue();
      this.validate();
    }
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled || !this.checked ? null : this.value);
  }

  private validate(): boolean {
    const input = this.shadowRoot?.querySelector('input') ?? null;
    if (!input || !this.internals) return true;
    if (this.required && !this.checked) {
      this.internals.setValidity({ valueMissing: true }, 'Please check this box to continue.', input);
      return false;
    }
    this.internals.setValidity({});
    return true;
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
    this.checked = this.defaultChecked;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state === this.value || state === 'checked';
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private onChange = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    event.stopPropagation();
    this.checked = input.checked;
    this.syncFormValue();
    this.validate();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  override render() {
    return html`
      <label part="base" class="wrap">
        <span class="control-wrap">
          <input
            part="control"
            class="control"
            type="checkbox"
            name=${ifDefined(this.name || undefined)}
            value=${ifDefined(this.value || undefined)}
            .checked=${this.checked}
            ?disabled=${this.disabled}
            ?required=${this.required}
            aria-describedby=${ifDefined(this.hint ? 'hint' : undefined)}
            @change=${this.onChange}
          />
          <span class="glyph" aria-hidden="true">${icon('check', 3)}</span>
        </span>
        <span class="copy">
          <span class="label"><slot>${this.label ?? ''}</slot></span>
          ${this.hint ? html`<span part="hint" id="hint" class="hint">${this.hint}</span>` : ''}
        </span>
      </label>
    `;
  }
}

defineElement('cm-checkbox', CmCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    'cm-checkbox': CmCheckbox;
  }
}
