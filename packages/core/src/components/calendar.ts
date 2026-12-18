import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, emit, icon } from '../internal/ui.js';

export const MONTH_NAMES = [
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

export function formatIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseIso(value: string | null | undefined): Date | null {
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

export function parseMonth(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return new Date(year, month - 1, 1);
}

export function toMonthValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

export function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

export function sameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function clampDate(date: Date, min: Date | null, max: Date | null): Date {
  if (min && date.getTime() < min.getTime()) return new Date(min.getFullYear(), min.getMonth(), min.getDate());
  if (max && date.getTime() > max.getTime()) return new Date(max.getFullYear(), max.getMonth(), max.getDate());
  return date;
}

export function formatDisplay(iso: string | null | undefined): string {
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
      padding-block: 4px 5px;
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

    @media (forced-colors: active) {
      .day:focus-visible {
        outline-color: Highlight;
      }

      .cell[aria-selected="true"] .day {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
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

defineElement('cm-calendar', CmCalendar);

declare global {
  interface HTMLElementTagNameMap {
    'cm-calendar': CmCalendar;
  }
}
