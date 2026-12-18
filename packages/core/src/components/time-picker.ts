import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, icon, nextId } from '../internal/ui.js';

export interface TimeOption {
  minutes: number;
  value: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Parses a 24-hour `HH:MM` string to minutes since midnight. */
export function parseTime(input: string | null | undefined): number | null {
  if (!input) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(input.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Formats minutes since midnight as a padded 24-hour `HH:MM` string. */
export function formatTime(minutes: number): string {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

export function buildTimeOptions(options: {
  step?: number;
  min?: string;
  max?: string;
  value?: string;
}): TimeOption[] {
  const step = clamp(Math.round(Number(options.step) || 15), 1, 60);
  const min = parseTime(options.min);
  const max = parseTime(options.max);
  const start = min ?? 0;
  const values: number[] = [];

  if (min === null || max === null || min <= max) {
    for (let minutes = start; minutes < 1440; minutes += step) {
      if (max !== null && minutes > max) break;
      values.push(minutes);
    }
  }

  const current = parseTime(options.value);
  if (
    current !== null &&
    !values.includes(current) &&
    (min === null || current >= min) &&
    (max === null || current <= max)
  ) {
    values.push(current);
    values.sort((a, b) => a - b);
  }

  return values.map((minutes) => ({ minutes, value: formatTime(minutes) }));
}

/**
 * `<cm-time-picker>` — a form-associated 24-hour time field with a flat
 * top-layer listbox. Values are `HH:MM` strings; `step` controls the minute
 * interval offered in the panel (default 15).
 *
 *   <cm-time-picker label="Doors" name="doors" value="19:30" step="15"></cm-time-picker>
 */
export class CmTimePicker extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    placeholder: { type: String, reflect: true },
    empty: { type: String, reflect: true },
    min: { type: String, reflect: true },
    max: { type: String, reflect: true },
    step: { type: Number, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    open: { state: true },
    activeIndex: { state: true },
  };

  declare name: string;
  declare value: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare placeholder: string;
  declare empty: string;
  declare min?: string;
  declare max?: string;
  declare step: number;
  declare disabled: boolean;
  declare required: boolean;
  declare open: boolean;
  declare activeIndex: number;

  private internals?: ElementInternals;
  private readonly panelId = nextId('cm-time-picker');
  private defaultValue = '';
  private initialized = false;
  private options: TimeOption[] = [];

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.ariaLabel = null;
    this.placeholder = 'Select a time';
    this.empty = 'No times available.';
    this.step = 15;
    this.disabled = false;
    this.required = false;
    this.open = false;
    this.activeIndex = -1;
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
      font-variant-numeric: tabular-nums;
    }

    .value.is-placeholder {
      color: var(--cm-tone-muted);
    }

    .clock {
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
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-inline-size: 160px;
      max-inline-size: min(260px, calc(100vw - 16px));
      max-block-size: min(320px, calc(100dvh - 16px));
      margin: 0;
      padding: 4px;
      border: var(--cm-popover-edge) solid var(--cm-tone-fg);
      border-radius: 0;
      overflow-y: auto;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    .panel[hidden] {
      display: none !important;
    }

    .option {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      inline-size: 100%;
      min-block-size: 40px;
      margin: 0;
      padding-block: 0;
      padding-inline: 12px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-mono);
      font-size: 0.8125rem;
      font-weight: 500;
      line-height: 1.25;
      text-align: start;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    .option.is-active {
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
    }

    .option[aria-disabled="true"] {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .option-check {
      display: inline-grid;
      place-items: center;
      flex: none;
      font-size: 15px;
      visibility: hidden;
    }

    .option[aria-selected="true"] .option-check {
      visibility: visible;
    }

    .empty {
      margin: 0;
      padding: 12px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      line-height: 1.35;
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

    @media (forced-colors: active) {
      .control:focus {
        outline-color: Highlight;
      }

      .option.is-active {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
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

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.initialized || changed.has('step') || changed.has('min') || changed.has('max') || changed.has('value')) {
      this.refreshOptions();
    }
  }

  protected override firstUpdated(): void {
    this.initialized = true;
    this.defaultValue = this.value;
    this.syncFormValue();
    this.validate();
    this.syncDomIds();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('step') || changed.has('min') || changed.has('max') || changed.has('value')) {
      this.syncDomIds();
    }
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
    if (changed.has('activeIndex') && this.open && this.activeIndex >= 0) {
      this.panel?.querySelector<HTMLElement>(`[data-index="${this.activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  }

  private get trigger(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector<HTMLButtonElement>('[part="control"]') ?? null;
  }

  private get panel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="panel"]') ?? null;
  }

  private refreshOptions(): void {
    this.options = buildTimeOptions({ step: this.step, min: this.min, max: this.max, value: this.value });
    if (this.activeIndex >= this.options.length) this.activeIndex = -1;
  }

  private syncDomIds(): void {
    const panel = this.panel;
    if (panel) panel.id = this.panelId;
    this.trigger?.setAttribute('aria-controls', this.panelId);
    this.shadowRoot?.querySelectorAll<HTMLElement>('[part="option"]').forEach((option, index) => {
      option.id = `${this.panelId}-opt-${index}`;
    });
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled ? null : this.value);
  }

  private validate(): boolean {
    const anchor = this.trigger ?? undefined;
    if (!this.internals) return true;
    let valid = true;
    const minutes = parseTime(this.value);
    const min = parseTime(this.min);
    const max = parseTime(this.max);

    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
      valid = false;
    } else if (this.required && !this.value) {
      this.internals.setValidity({ valueMissing: true }, 'Please select a time.', anchor);
      valid = false;
    } else if (this.value && minutes === null) {
      this.internals.setValidity({ badInput: true }, 'Use a 24-hour time in HH:MM format.', anchor);
      valid = false;
    } else if (minutes !== null && min !== null && minutes < min) {
      this.internals.setValidity({ rangeUnderflow: true }, `Choose a time on or after ${formatTime(min)}.`, anchor);
      valid = false;
    } else if (minutes !== null && max !== null && minutes > max) {
      this.internals.setValidity({ rangeOverflow: true }, `Choose a time on or before ${formatTime(max)}.`, anchor);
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

  private openAt(edge: 'first' | 'last' | 'selected' = 'selected'): void {
    if (this.disabled || this.open) return;
    if (!this.options.length) {
      this.activeIndex = -1;
      this.open = true;
      return;
    }
    if (edge === 'selected') {
      const selected = this.options.findIndex((option) => option.value === this.value);
      this.activeIndex = selected >= 0 ? selected : 0;
    } else {
      this.activeIndex = edge === 'first' ? 0 : this.options.length - 1;
    }
    this.open = true;
  }

  show(): void {
    this.openAt('selected');
  }

  close(refocus = false): void {
    if (!this.open) return;
    this.open = false;
    this.activeIndex = -1;
    if (refocus) this.trigger?.focus();
  }

  private selectIndex(index: number): void {
    const option = this.options[index];
    if (!option) return;
    const changed = this.value !== option.value;
    this.value = option.value;
    this.close(true);
    this.syncFormValue();
    this.validate();
    if (changed) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private moveActive(delta: number): void {
    if (!this.options.length) return;
    const current = this.activeIndex;
    const next =
      current < 0
        ? delta > 0
          ? 0
          : this.options.length - 1
        : (current + delta + this.options.length) % this.options.length;
    this.activeIndex = next;
  }

  private setActiveEdge(edge: 'first' | 'last'): void {
    if (!this.options.length) return;
    this.activeIndex = edge === 'first' ? 0 : this.options.length - 1;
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
    panel.style.minWidth = `${Math.max(160, Math.min(rect.width, window.innerWidth - margin * 2))}px`;

    const panelRect = panel.getBoundingClientRect();
    const width = panelRect.width || Math.max(160, rect.width);
    const height = panelRect.height || 200;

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

  private onTriggerClick = (): void => {
    if (this.disabled) return;
    if (this.open) this.close(false);
    else this.openAt('selected');
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (this.open) {
          if (this.activeIndex >= 0) this.selectIndex(this.activeIndex);
        } else {
          this.openAt('selected');
        }
        return;
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (this.open) {
          this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
        } else if (this.options.some((option) => option.value === this.value)) {
          this.openAt('selected');
        } else {
          this.openAt(event.key === 'ArrowDown' ? 'first' : 'last');
        }
        return;
      case 'Home':
        if (this.open) {
          event.preventDefault();
          this.setActiveEdge('first');
        }
        return;
      case 'End':
        if (this.open) {
          event.preventDefault();
          this.setActiveEdge('last');
        }
        return;
      case 'Escape':
        if (this.open) {
          event.preventDefault();
          this.close(true);
        }
        return;
      case 'Tab':
        if (this.open) this.close(false);
        return;
    }
  };

  private onPanelMouseDown = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private onPanelClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    const row = target?.closest<HTMLElement>('[data-index]');
    if (!row) return;
    const index = Number(row.dataset.index);
    if (Number.isInteger(index)) this.selectIndex(index);
  };

  override render() {
    const minutes = parseTime(this.value);
    const hasValue = minutes !== null;
    const display = hasValue ? formatTime(minutes) : '';
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const activeId = this.open && this.activeIndex >= 0 ? `${this.panelId}-opt-${this.activeIndex}` : undefined;

    return html`
      <div part="field" class="field">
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
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded=${String(this.open)}
          aria-controls=${this.panelId}
          aria-activedescendant=${ifDefined(activeId)}
          aria-label=${ifDefined(this.ariaLabel || undefined)}
          aria-invalid=${this.error ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          ?disabled=${this.disabled}
          @click=${this.onTriggerClick}
          @keydown=${this.onTriggerKeydown}
        >
          <span class="value ${hasValue ? '' : 'is-placeholder'}">${hasValue ? display : this.placeholder}</span>
          <span class="clock" aria-hidden="true">${icon('clock', 2.25)}</span>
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
          role="listbox"
          aria-label=${ifDefined(this.label || this.ariaLabel || 'Choose a time')}
          popover="manual"
          ?hidden=${!this.open}
          @mousedown=${this.onPanelMouseDown}
          @click=${this.onPanelClick}
        >
          ${this.options.length
            ? this.options.map(
                (option, index) => html`
                  <div
                    part="option"
                    class="option ${index === this.activeIndex ? 'is-active' : ''}"
                    id=${`${this.panelId}-opt-${index}`}
                    role="option"
                    aria-selected=${String(option.value === display)}
                    data-index=${index}
                    data-value=${option.value}
                  >
                    <span>${option.value}</span>
                    <span class="option-check" aria-hidden="true">${icon('check', 2.6)}</span>
                  </div>
                `,
              )
            : html`<p part="empty" class="empty">${this.empty}</p>`}
        </div>
      </div>
    `;
  }
}

defineElement('cm-time-picker', CmTimePicker);

declare global {
  interface HTMLElementTagNameMap {
    'cm-time-picker': CmTimePicker;
  }
}
