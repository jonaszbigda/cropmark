import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, icon, nextId } from '../internal/ui.js';
import { CmCalendar, addMonths, clampDate, formatDisplay, parseIso, startOfMonth, toMonthValue } from './calendar.js';

/**
 * `<cm-date-range>` — a form-associated ISO date range with two linked
 * top-layer calendars for start and end dates.
 *
 * Markup:
 *   <cm-date-range label="Festival stay" name="stay" min="2026-12-01" max="2027-12-31"></cm-date-range>
 *
 * `start` and `end` are YYYY-MM-DD strings (or empty). When submitted in a form
 * with `name="stay"`, the values are contributed as `stay-start` and
 * `stay-end`. The entry registers both cm-date-range and cm-calendar.
 */
export class CmDateRange extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    start: { type: String, reflect: true },
    end: { type: String, reflect: true },
    min: { type: String, reflect: true },
    max: { type: String, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    placeholder: { type: String, reflect: true },
    weekStart: { type: Number, attribute: 'week-start', reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    open: { state: true },
  };

  declare name: string;
  declare start: string;
  declare end: string;
  declare min?: string;
  declare max?: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare placeholder: string;
  declare weekStart: number;
  declare disabled: boolean;
  declare required: boolean;
  declare open: boolean;

  private internals?: ElementInternals;
  private readonly panelId = nextId('cm-date-range');
  private defaultStart = '';
  private defaultEnd = '';
  private initialized = false;

  constructor() {
    super();
    this.name = '';
    this.start = '';
    this.end = '';
    this.ariaLabel = null;
    this.placeholder = 'Select dates';
    this.weekStart = 1;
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
      inline-size: max-content;
      max-inline-size: min(660px, calc(100vw - 16px));
      max-block-size: min(540px, calc(100dvh - 16px));
      margin: 0;
      padding: 0;
      border: var(--cm-popover-edge) solid var(--cm-tone-fg);
      border-radius: 0;
      overflow: auto;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    .panel[hidden] {
      display: none !important;
    }

    .calendars {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
    }

    .pane {
      flex: 0 0 auto;
      padding: 8px;
    }

    .pane-label {
      margin: 0 0 4px;
      padding-inline-start: 4px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.625rem;
      font-weight: 650;
      line-height: 1.2;
      letter-spacing: 0.08em;
      text-transform: uppercase;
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
    if (!this.initialized) {
      this.defaultStart = this.start;
      this.defaultEnd = this.end;
      this.initialized = true;
    }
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
    if (changed.has('name') || changed.has('start') || changed.has('end') || changed.has('error') || changed.has('required') || changed.has('disabled')) {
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

  private calendar(name: 'start' | 'end'): CmCalendar | null {
    return this.shadowRoot?.querySelector<CmCalendar>(`cm-calendar[data-side="${name}"]`) ?? null;
  }

  private minDate(): Date | null {
    return parseIso(this.min);
  }

  private maxDate(): Date | null {
    return parseIso(this.max);
  }

  private effectiveEndMin(): string | undefined {
    const start = parseIso(this.start);
    if (!start) return this.min || undefined;
    return this.start;
  }

  private syncFormValue(): void {
    if (!this.internals) return;
    if (this.disabled || (!this.start && !this.end)) {
      this.internals.setFormValue(null);
      return;
    }
    const prefix = this.name || 'range';
    const data = new FormData();
    data.append(`${prefix}-start`, this.start || '');
    data.append(`${prefix}-end`, this.end || '');
    this.internals.setFormValue(data);
  }

  private validate(): boolean {
    const anchor = this.trigger ?? undefined;
    if (!this.internals) return true;
    const start = parseIso(this.start);
    const end = parseIso(this.end);
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
      valid = false;
    } else if (this.required && (!this.start || !this.end)) {
      this.internals.setValidity({ valueMissing: true }, 'Please choose a start and end date.', anchor);
      valid = false;
    } else if (start && end && end.getTime() < start.getTime()) {
      this.internals.setValidity({ customError: true }, 'End date must be on or after the start date.', anchor);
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
    this.start = this.defaultStart;
    this.end = this.defaultEnd;
    this.close(false);
    this.validate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (state instanceof FormData) {
      const prefix = this.name || 'range';
      const start = state.get(`${prefix}-start`);
      const end = state.get(`${prefix}-end`);
      if (typeof start === 'string') this.start = start;
      if (typeof end === 'string') this.end = end;
    }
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
    const width = panelRect.width || 620;
    const height = panelRect.height || 360;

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

  private initialStartMonth(): Date {
    const min = this.minDate();
    const max = this.maxDate();
    const raw = parseIso(this.start) ?? parseIso(this.end) ?? new Date();
    return startOfMonth(
      clampDate(
        startOfMonth(raw),
        min ? startOfMonth(min) : null,
        max ? startOfMonth(max) : null,
      ),
    );
  }

  private initialEndMonth(startMonth: Date): Date {
    const min = this.minDate();
    const max = this.maxDate();
    const raw = parseIso(this.end) ?? addMonths(startMonth, 1);
    const floor = min ? startOfMonth(min) : null;
    const ceiling = max ? startOfMonth(max) : null;
    return startOfMonth(clampDate(startOfMonth(raw), floor, ceiling));
  }

  private async prepareCalendars(): Promise<void> {
    const startCalendar = this.calendar('start');
    const endCalendar = this.calendar('end');
    if (!startCalendar || !endCalendar) return;
    const startMonth = this.initialStartMonth();
    const endMonth = this.initialEndMonth(startMonth);
    startCalendar.month = toMonthValue(startMonth);
    endCalendar.month = toMonthValue(endMonth);
    await startCalendar.updateComplete;
    await endCalendar.updateComplete;
    await startCalendar.focusDate(this.start || undefined);
  }

  async show(): Promise<void> {
    if (this.disabled || this.open) return;
    this.open = true;
    await this.updateComplete;
    await this.prepareCalendars();
    this.position();
  }

  close(refocus = false): void {
    if (!this.open) return;
    this.open = false;
    this.hidePanel();
    if (refocus) this.trigger?.focus();
  }

  private setRange(start: string, end: string, emitEvents = true): void {
    const changed = this.start !== start || this.end !== end;
    this.start = start;
    this.end = end;
    this.syncFormValue();
    this.validate();
    if (changed && emitEvents) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private onStartSelect = (event: Event): void => {
    const iso = (event as CustomEvent<{ value: string }>).detail?.value;
    if (!iso || !parseIso(iso)) return;
    const currentEnd = parseIso(this.end);
    const nextStart = parseIso(iso);
    const clearEnd = Boolean(currentEnd && nextStart && currentEnd.getTime() < nextStart.getTime());
    this.setRange(iso, clearEnd ? '' : this.end, true);
  };

  private onEndSelect = (event: Event): void => {
    const iso = (event as CustomEvent<{ value: string }>).detail?.value;
    if (!iso || !parseIso(iso)) return;
    if (!this.start) {
      this.setRange(iso, '', true);
      return;
    }
    this.setRange(this.start, iso, true);
    this.close(true);
  };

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

  clear(): void {
    this.setRange('', '', false);
  }

  private displayText(): { text: string; placeholder: boolean } {
    const start = formatDisplay(this.start);
    const end = formatDisplay(this.end);
    if (start && end) return { text: `${start} – ${end}`, placeholder: false };
    if (start) return { text: `${start} – Select end`, placeholder: false };
    if (end) return { text: `Select start – ${end}`, placeholder: false };
    return { text: this.placeholder, placeholder: true };
  }

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const display = this.displayText();
    const endMin = this.effectiveEndMin();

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
          <span class="value ${display.placeholder ? 'is-placeholder' : ''}">${display.text}</span>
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
          aria-label=${this.label || this.ariaLabel || 'Select a date range'}
          popover="manual"
          ?hidden=${!this.open}
        >
          <div part="calendars" class="calendars">
            <div part="pane" class="pane">
              <p part="pane-label" class="pane-label">Start</p>
              <cm-calendar
                data-side="start"
                .value=${this.start}
                min=${ifDefined(this.min || undefined)}
                max=${ifDefined(this.max || undefined)}
                week-start=${this.weekStart}
                label="Start date"
                @cm-calendar-select=${this.onStartSelect}
              ></cm-calendar>
            </div>
            <div part="pane" class="pane">
              <p part="pane-label" class="pane-label">End</p>
              <cm-calendar
                data-side="end"
                .value=${this.end}
                min=${ifDefined(endMin)}
                max=${ifDefined(this.max || undefined)}
                week-start=${this.weekStart}
                label="End date"
                @cm-calendar-select=${this.onEndSelect}
              ></cm-calendar>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

defineElement('cm-date-range', CmDateRange);

declare global {
  interface HTMLElementTagNameMap {
    'cm-date-range': CmDateRange;
  }
}
