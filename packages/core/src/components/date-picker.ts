import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, emit, icon, nextId } from '../internal/ui.js';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseIso(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function parseMonth(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return new Date(year, month - 1, 1);
}

function toMonthValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

function sameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function clampDate(date: Date, min: Date | null, max: Date | null): Date {
  if (min && date.getTime() < min.getTime()) return new Date(min.getFullYear(), min.getMonth(), min.getDate());
  if (max && date.getTime() > max.getTime()) return new Date(max.getFullYear(), max.getMonth(), max.getDate());
  return date;
}

function formatDisplay(iso: string | null | undefined): string {
  const date = parseIso(iso);
  if (!date) return '';
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * `<cm-calendar>` — a flat, keyboard-complete month grid.
 *
 * Usable on its own:
 *   <cm-calendar value="2026-12-18" min="2026-01-01" max="2027-12-31"></cm-calendar>
 *
 * Arrow keys move by day or week; PageUp / PageDown change month; Shift with
 * PageUp / PageDown changes year; Enter or Space selects the focused day.
 * Select with the pointer or keyboard; listen for `cm-calendar-select`.
 */
export class CmCalendar extends LitElement {
  static properties = {
    value: { type: String, reflect: true },
    min: { type: String, reflect: true },
    max: { type: String, reflect: true },
    month: { type: String, reflect: true },
    weekStart: { type: Number, attribute: 'week-start', reflect: true },
    label: { type: String, reflect: true },
    activeIso: { state: true },
  };

  declare value: string;
  declare min?: string;
  declare max?: string;
  declare month: string;
  declare weekStart: number;
  declare label: string;
  declare activeIso: string;

  private readonly initialToday = new Date();

  constructor() {
    super();
    this.value = '';
    this.weekStart = 1;
    this.label = 'Calendar';
    this.activeIso = '';
  }

  static styles = css`
    :host {
      display: inline-block;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
    }

    .calendar {
      box-sizing: border-box;
      inline-size: max-content;
      padding: 8px;
      background: var(--cm-gradient, none) var(--cm-tone-bg);
      color: var(--cm-tone-fg);
      accent-color: var(--cm-action);
    }

    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      margin-block-end: 6px;
    }

    .month {
      flex: 1 1 auto;
      padding-inline: 4px;
      font-family: var(--cm-font-sans);
      font-size: 0.9rem;
      font-weight: 720;
      line-height: 1.2;
      letter-spacing: -0.015em;
      text-align: start;
    }

    .nav {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 36px;
      block-size: 36px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 15px;
      cursor: pointer;
      appearance: none;
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
      -webkit-tap-highlight-color: transparent;
    }

    .nav:hover:not(:disabled) {
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
    }

    .nav:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 0;
    }

    .nav:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .grid {
      border-collapse: collapse;
      table-layout: fixed;
    }

    .weekday {
      inline-size: var(--cm-calendar-cell, 40px);
      padding: 4px 0 5px;
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.625rem;
      font-weight: 650;
      line-height: 1;
      letter-spacing: 0.04em;
      text-align: center;
      text-transform: uppercase;
    }

    .cell {
      padding: 1px;
      text-align: center;
    }

    .day {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      inline-size: var(--cm-calendar-cell, 40px);
      block-size: var(--cm-calendar-cell, 40px);
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      font-weight: 550;
      line-height: 1;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
    }

    .day:hover:not(:disabled) {
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
    }

    .day:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: -2px;
    }

    .day:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .cell[aria-selected="true"] .day {
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-weight: 720;
    }

    .day.is-today {
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 3px;
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    this.ensureMonth();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') && parseIso(this.value)) {
      const month = parseIso(this.value)!;
      this.month = toMonthValue(month);
    }
    if (changed.has('month') || changed.has('min') || changed.has('max')) {
      this.ensureMonth();
    }
  }

  private minDate(): Date | null {
    return parseIso(this.min);
  }

  private maxDate(): Date | null {
    return parseIso(this.max);
  }

  private visibleMonth(): Date {
    const raw = parseMonth(this.month) ?? parseIso(this.value) ?? new Date();
    return this.clampMonth(startOfMonth(raw));
  }

  private clampMonth(month: Date): Date {
    const min = this.minDate();
    const max = this.maxDate();
    if (min && month.getTime() < startOfMonth(min).getTime()) return startOfMonth(min);
    if (max && month.getTime() > startOfMonth(max).getTime()) return startOfMonth(max);
    return month;
  }

  private ensureMonth(): void {
    const raw = parseMonth(this.month) ?? parseIso(this.value) ?? new Date();
    const next = toMonthValue(this.clampMonth(startOfMonth(raw)));
    if (this.month !== next) this.month = next;
  }

  private weekStartIndex(): number {
    return ((Math.floor(this.weekStart) % 7) + 7) % 7;
  }

  private isDisabled(date: Date): boolean {
    const min = this.minDate();
    const max = this.maxDate();
    if (min && date.getTime() < min.getTime()) return true;
    if (max && date.getTime() > max.getTime()) return true;
    return false;
  }

  private firstEnabledInMonth(month: Date): Date | null {
    const days = daysInMonth(month);
    for (let day = 1; day <= days; day += 1) {
      const candidate = new Date(month.getFullYear(), month.getMonth(), day);
      if (!this.isDisabled(candidate)) return candidate;
    }
    return null;
  }

  private tabbableIso(month: Date): string {
    const active = parseIso(this.activeIso);
    if (active && active.getFullYear() === month.getFullYear() && active.getMonth() === month.getMonth() && !this.isDisabled(active)) {
      return formatIso(active);
    }
    const selected = parseIso(this.value);
    if (
      selected &&
      selected.getFullYear() === month.getFullYear() &&
      selected.getMonth() === month.getMonth() &&
      !this.isDisabled(selected)
    ) {
      return formatIso(selected);
    }
    const first = this.firstEnabledInMonth(month);
    return first ? formatIso(first) : '';
  }

  private changeMonth(next: Date, options: { emit?: boolean; focusIso?: string } = {}): void {
    const target = this.clampMonth(startOfMonth(next));
    const value = toMonthValue(target);
    const changed = this.month !== value;
    this.month = value;
    if (options.focusIso) this.activeIso = options.focusIso;
    if (changed && options.emit !== false) emit(this, 'cm-calendar-month-change', { month: value });
  }

  private selectDate(iso: string): void {
    const date = parseIso(iso);
    if (!date || this.isDisabled(date)) return;
    this.value = iso;
    this.activeIso = iso;
    emit(this, 'cm-calendar-select', { value: iso });
  }

  private focusDay(iso: string): void {
    this.activeIso = iso;
    void this.updateComplete.then(() => {
      this.shadowRoot?.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`)?.focus();
    });
  }

  async focusDate(iso?: string): Promise<void> {
    const candidate = parseIso(iso) ?? parseIso(this.value) ?? this.firstEnabledInMonth(this.visibleMonth()) ?? new Date();
    const target = clampDate(candidate, this.minDate(), this.maxDate());
    const targetMonth = toMonthValue(target);
    if (this.month !== targetMonth) this.month = targetMonth;
    this.activeIso = formatIso(target);
    await this.updateComplete;
    this.shadowRoot?.querySelector<HTMLButtonElement>(`button[data-date="${this.activeIso}"]`)?.focus();
  }

  private onNavClick = (event: MouseEvent): void => {
    const button = (event.currentTarget as HTMLElement | null)?.closest<HTMLElement>('[data-nav]');
    if (!button) return;
    const delta = button.dataset.nav === 'prev' ? -1 : 1;
    const next = addMonths(this.visibleMonth(), delta);
    const selected = parseIso(this.value);
    const desiredDay = Math.min(selected ? selected.getDate() : 1, daysInMonth(next));
    const target = clampDate(
      new Date(next.getFullYear(), next.getMonth(), desiredDay),
      this.minDate(),
      this.maxDate(),
    );
    this.changeMonth(next, { focusIso: formatIso(target) });
  };

  private moveFocus(target: Date, event: KeyboardEvent): void {
    event.preventDefault();
    const min = this.minDate();
    const max = this.maxDate();
    let clamped = target;
    if (min && clamped.getTime() < min.getTime()) clamped = new Date(min.getFullYear(), min.getMonth(), min.getDate());
    if (max && clamped.getTime() > max.getTime()) clamped = new Date(max.getFullYear(), max.getMonth(), max.getDate());
    const iso = formatIso(clamped);
    const monthValue = toMonthValue(clamped);
    if (monthValue !== this.month) {
      this.changeMonth(clamped, { focusIso: iso });
      void this.updateComplete.then(() => {
        this.shadowRoot?.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`)?.focus();
      });
    } else {
      this.focusDay(iso);
    }
  }

  private onDayKeydown = (event: KeyboardEvent): void => {
    const button = event.currentTarget as HTMLButtonElement;
    const current = parseIso(button.dataset.date);
    if (!current) return;
    let target: Date | null = null;
    switch (event.key) {
      case 'ArrowLeft':
        target = addDays(current, -1);
        break;
      case 'ArrowRight':
        target = addDays(current, 1);
        break;
      case 'ArrowUp':
        target = addDays(current, -7);
        break;
      case 'ArrowDown':
        target = addDays(current, 7);
        break;
      case 'Home': {
        const offset = (current.getDay() - this.weekStartIndex() + 7) % 7;
        target = addDays(current, -offset);
        break;
      }
      case 'End': {
        const offset = (current.getDay() - this.weekStartIndex() + 7) % 7;
        target = addDays(current, 6 - offset);
        break;
      }
      case 'PageUp':
        target = event.shiftKey
          ? new Date(
              current.getFullYear() - 1,
              current.getMonth(),
              Math.min(current.getDate(), daysInMonth(new Date(current.getFullYear() - 1, current.getMonth() + 1, 0))),
            )
          : new Date(
              current.getFullYear(),
              current.getMonth() - 1,
              Math.min(current.getDate(), daysInMonth(new Date(current.getFullYear(), current.getMonth(), 0))),
            );
        break;
      case 'PageDown':
        target = event.shiftKey
          ? new Date(
              current.getFullYear() + 1,
              current.getMonth(),
              Math.min(current.getDate(), daysInMonth(new Date(current.getFullYear() + 1, current.getMonth() + 1, 0))),
            )
          : new Date(
              current.getFullYear(),
              current.getMonth() + 1,
              Math.min(current.getDate(), daysInMonth(new Date(current.getFullYear(), current.getMonth() + 2, 0))),
            );
        break;
      default:
        return;
    }
    this.moveFocus(target, event);
  };

  private onDayFocus = (event: FocusEvent): void => {
    const button = event.currentTarget as HTMLButtonElement;
    const iso = button.dataset.date;
    if (iso) this.activeIso = iso;
  };

  override render() {
    const month = this.visibleMonth();
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const days = daysInMonth(month);
    const weekStart = this.weekStartIndex();
    const offset = (new Date(year, monthIndex, 1).getDay() - weekStart + 7) % 7;
    const tabbable = this.tabbableIso(month);
    const todayIso = formatIso(this.initialToday);
    const selectedDate = parseIso(this.value);
    const min = this.minDate();
    const max = this.maxDate();
    const prevDisabled = Boolean(min && startOfMonth(month).getTime() <= startOfMonth(min).getTime());
    const nextDisabled = Boolean(max && startOfMonth(month).getTime() >= startOfMonth(max).getTime());

    const weekCount = Math.ceil((offset + days) / 7);
    const weeks = Array.from({ length: weekCount }, (_, row) => {
      const cells = Array.from({ length: 7 }, (_, col) => {
        const dayNumber = row * 7 + col - offset + 1;
        if (dayNumber < 1 || dayNumber > days) {
          return html`<td class="cell blank" role="presentation" aria-hidden="true"></td>`;
        }
        const date = new Date(year, monthIndex, dayNumber);
        const iso = formatIso(date);
        const disabled = this.isDisabled(date);
        const selected = sameDay(date, selectedDate);
        return html`
          <td
            class="cell"
            role="gridcell"
            aria-selected=${selected ? 'true' : 'false'}
          >
            <button
              part="day"
              class="day ${iso === todayIso ? 'is-today' : ''}"
              type="button"
              data-date=${iso}
              aria-label=${`${WEEKDAY_LONG[date.getDay()]}, ${dayNumber} ${MONTH_NAMES[monthIndex]} ${year}`}
              aria-current=${ifDefined(iso === todayIso ? 'date' : undefined)}
              tabindex=${iso === tabbable ? '0' : '-1'}
              ?disabled=${disabled}
              @click=${() => this.selectDate(iso)}
              @keydown=${this.onDayKeydown}
              @focus=${this.onDayFocus}
            >
              ${dayNumber}
            </button>
          </td>
        `;
      });
      return html`<tr role="row">${cells}</tr>`;
    });

    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const weekday = (weekStart + index) % 7;
      return html`<th
        part="weekday"
        class="weekday"
        scope="col"
        abbr=${WEEKDAY_LONG[weekday]}
      >
        ${WEEKDAY_SHORT[weekday]}
      </th>`;
    });

    return html`
      <div part="base" class="calendar">
        <div part="head" class="head">
          <button
            part="nav"
            class="nav"
            type="button"
            data-nav="prev"
            aria-label="Previous month"
            ?disabled=${prevDisabled}
            @click=${this.onNavClick}
          >
            ${icon('chevron-left', 2.25)}
          </button>
          <span part="month" class="month" aria-live="polite">${MONTH_NAMES[monthIndex]} ${year}</span>
          <button
            part="nav"
            class="nav"
            type="button"
            data-nav="next"
            aria-label="Next month"
            ?disabled=${nextDisabled}
            @click=${this.onNavClick}
          >
            ${icon('chevron-right', 2.25)}
          </button>
        </div>
        <table part="grid" class="grid" role="grid" aria-label=${`${this.label}: ${MONTH_NAMES[monthIndex]} ${year}`}>
          <thead>
            <tr role="row">${weekdays}</tr>
          </thead>
          <tbody>
            ${weeks}
          </tbody>
        </table>
      </div>
    `;
  }
}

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
      padding: 0 12px 0 14px;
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

defineElement('cm-calendar', CmCalendar);
defineElement('cm-date-picker', CmDatePicker);

declare global {
  interface HTMLElementTagNameMap {
    'cm-calendar': CmCalendar;
    'cm-date-picker': CmDatePicker;
  }
}
