import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, icon, nextId } from '../internal/ui.js';
import { CmCalendar, clampDate, formatDisplay, formatIso, parseIso, toMonthValue } from './calendar.js';

/**
 * `<cm-date-picker>` — a form-associated ISO date field with a top-layer calendar.
 *
 * Markup:
 *   <cm-date-picker label="Programme date" name="date" value="2026-12-18"></cm-date-picker>
 *
 * Value is always a `YYYY-MM-DD` string (or empty). The panel opens in the
 * browser top layer, so it never gets clipped by a tile or dialog.
 */
export class CmDatePicker extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    placeholder: { type: String, reflect: true },
    min: { type: String, reflect: true },
    max: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    open: { state: true },
  };

  declare name: string;
  declare value: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare placeholder: string;
  declare min?: string;
  declare max?: string;
  declare disabled: boolean;
  declare required: boolean;
  declare open: boolean;

  private internals?: ElementInternals;
  private readonly panelId = nextId('cm-date-picker');
  private defaultValue = '';
  private initialized = false;

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.ariaLabel = null;
    this.placeholder = 'Select a date';
    this.disabled = false;
    this.required = false;
    this.open = false;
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
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      inline-size: 100%;
      min-block-size: var(--cm-control-height);
      margin: 0;
      padding-block: 0;
      padding-inline: 14px 12px;
      border: var(--cm-border) solid var(--cm-tone-fg);
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 500;
      line-height: 1.2;
      text-align: start;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease);
    }

    .control:hover:not(:disabled),
    .control[aria-expanded="true"]:not(:disabled) {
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
    }

    .value {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .value.is-placeholder {
      color: var(--cm-tone-muted);
    }

    .chev {
      display: inline-grid;
      place-items: center;
      flex: none;
      font-size: 17px;
    }

    .panel {
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      z-index: 900;
      display: block;
      margin: 0;
      padding: 0;
      border: var(--cm-popover-edge) solid var(--cm-tone-fg);
      border-radius: 0;
      overflow: hidden;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    .panel[hidden] {
      display: none !important;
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
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
      document.addEventListener('focusin', this.onDocumentFocusIn, true);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onViewportChange);
      window.addEventListener('scroll', this.onViewportChange, true);
    }
    this.syncFormValue();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
      document.removeEventListener('focusin', this.onDocumentFocusIn, true);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onViewportChange);
      window.removeEventListener('scroll', this.onViewportChange, true);
    }
    this.close(false);
    this.hidePanel();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('error') || changed.has('required') || changed.has('disabled')) {
      this.syncFormValue();
      this.validate();
    }
    if (changed.has('disabled') && this.disabled && this.open) {
      this.close(false);
    }
    if (changed.has('open')) {
      if (this.open) this.showPanel();
      else this.hidePanel();
    }
  }

  private get trigger(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector<HTMLButtonElement>('[part="control"]') ?? null;
  }

  private get panel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="panel"]') ?? null;
  }

  private get calendar(): CmCalendar | null {
    return this.shadowRoot?.querySelector<CmCalendar>('cm-calendar') ?? null;
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled ? null : this.value);
  }

  private validate(): boolean {
    const anchor = this.trigger ?? undefined;
    if (!this.internals) return true;
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
      valid = false;
    } else if (this.required && !this.value) {
      this.internals.setValidity({ valueMissing: true }, 'Please select a date.', anchor);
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
    this.close(false);
    this.validate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private isPopoverOpen(panel: HTMLElement): boolean {
    return typeof panel.showPopover === 'function' && panel.matches(':popover-open');
  }

  private showPanel(): void {
    const panel = this.panel;
    if (!panel) return;
    panel.hidden = false;
    if (typeof panel.showPopover === 'function' && !this.isPopoverOpen(panel)) {
      try {
        panel.showPopover();
      } catch {
        /* Fall back to a fixed-position panel if the popover cannot open. */
      }
    }
    this.position();
  }

  private hidePanel(): void {
    const panel = this.panel;
    if (!panel) return;
    if (this.isPopoverOpen(panel)) {
      try {
        panel.hidePopover();
      } catch {
        /* noop */
      }
    }
    panel.hidden = true;
  }

  private position(): void {
    const panel = this.panel;
    const trigger = this.trigger;
    if (!panel || !trigger || panel.hidden) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 8;
    const panelRect = panel.getBoundingClientRect();
    const width = panelRect.width || 300;
    const height = panelRect.height || 300;

    let left = rect.left;
    if (left + width > window.innerWidth - margin) left = rect.right - width;
    left = clamp(left, margin, Math.max(margin, window.innerWidth - width - margin));

    let top = rect.bottom + 4;
    if (top + height > window.innerHeight - margin) {
      const above = rect.top - height - 4;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - height - margin);
    }

    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }

  private clampToBounds(date: Date): Date {
    return clampDate(date, parseIso(this.min), parseIso(this.max));
  }

  private initialCalendarDate(): Date {
    const today = new Date();
    return this.clampToBounds(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  }

  private async prepareCalendar(): Promise<void> {
    const calendar = this.calendar;
    if (!calendar) return;
    const selected = parseIso(this.value);
    const target = selected ? this.clampToBounds(selected) : this.initialCalendarDate();
    calendar.month = toMonthValue(target);
    await calendar.updateComplete;
    await calendar.focusDate(this.value || undefined);
  }

  async show(): Promise<void> {
    if (this.disabled || this.open) return;
    this.open = true;
    await this.updateComplete;
    await this.prepareCalendar();
    this.position();
  }

  close(refocus = false): void {
    if (!this.open) return;
    this.open = false;
    this.hidePanel();
    if (refocus) this.trigger?.focus();
  }

  private selectDate(iso: string): void {
    const date = parseIso(iso);
    if (!date) return;
    const changed = this.value !== iso;
    this.value = iso;
    this.close(true);
    this.syncFormValue();
    this.validate();
    if (changed) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private onTriggerClick = (): void => {
    if (this.disabled) return;
    if (this.open) this.close(false);
    else void this.show();
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      void this.show();
    } else if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close(true);
    }
  };

  private onComponentKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close(true);
    }
  };

  private onCalendarSelect = (event: Event): void => {
    const iso = (event as CustomEvent<{ value: string }>).detail?.value;
    if (iso) this.selectDate(iso);
  };

  private onPanelMouseDown = (event: MouseEvent): void => {
    if ((event.target as HTMLElement | null)?.closest('[part="panel"]') === event.currentTarget) {
      /* Keep clicks on the panel frame from closing it. */
    }
  };

  private onViewportChange = (): void => {
    if (this.open) this.position();
  };

  private onDocumentPointerDown = (event: Event): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) this.close(false);
  };

  private onDocumentFocusIn = (event: Event): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) this.close(false);
  };

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const display = formatDisplay(this.value);
    const hasValue = Boolean(display);

    return html`
      <div part="field" class="field" @keydown=${this.onComponentKeydown}>
        ${this.label
          ? html`<label part="label" class="label" for="control">
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </label>`
          : ''}
        <button
          id="control"
          part="control"
          class="control ${this.error ? 'has-error' : ''}"
          type="button"
          aria-haspopup="dialog"
          aria-expanded=${String(this.open)}
          aria-controls=${this.panelId}
          aria-label=${ifDefined(this.ariaLabel || undefined)}
          aria-invalid=${this.error ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          ?disabled=${this.disabled}
          @click=${this.onTriggerClick}
          @keydown=${this.onTriggerKeydown}
        >
          <span class="value ${hasValue ? '' : 'is-placeholder'}">${hasValue ? display : this.placeholder}</span>
          <span class="chev" aria-hidden="true">${icon('calendar', 2.25)}</span>
        </button>
        ${this.error
          ? html`<p part="error" id="error" class="error" role="alert">
              <span class="error-icon" aria-hidden="true">${icon('alert', 2.25)}</span>
              <span>${this.error}</span>
            </p>`
          : this.hint
            ? html`<p part="hint" id="hint" class="hint">${this.hint}</p>`
            : ''}
        <div
          part="panel"
          class="panel"
          id=${this.panelId}
          role="dialog"
          aria-label=${ifDefined(this.label || this.ariaLabel || 'Choose a date')}
          popover="manual"
          ?hidden=${!this.open}
          @mousedown=${this.onPanelMouseDown}
        >
          <cm-calendar
            .value=${this.value}
            min=${ifDefined(this.min || undefined)}
            max=${ifDefined(this.max || undefined)}
            label=${this.label || this.ariaLabel || 'Calendar'}
            @cm-calendar-select=${this.onCalendarSelect}
          ></cm-calendar>
        </div>
      </div>
    `;
  }
}

defineElement('cm-date-picker', CmDatePicker);

declare global {
  interface HTMLElementTagNameMap {
    'cm-date-picker': CmDatePicker;
  }
}
