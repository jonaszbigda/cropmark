import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, emit, icon, nextId } from '../internal/ui.js';

interface TagOption {
  value: string;
  label: string;
  disabled: boolean;
}

/** Splits a comma-separated tag value into a trimmed, deduplicated list. */
export function splitTagValues(value: string | null | undefined): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  const next: string[] = [];
  for (const part of value.split(',')) {
    const item = part.trim();
    if (!item || seen.has(item)) continue;
    seen.add(item);
    next.push(item);
  }
  return next;
}

/** Joins tag values back into the comma-separated form value. */
export function joinTagValues(values: readonly string[]): string {
  return values.join(',');
}

/**
 * `<cm-tag-input>` — a form-associated multi-select and free tag field.
 *
 * Provide native `<option>` children for suggestions; add `allow-custom` to
 * accept typed values that are not in the list. `value` is a comma-separated
 * list of selected values.
 *
 *   <cm-tag-input label="Stages" name="stages" value="main,harbour">
 *     <option value="main">Main Stage</option>
 *     <option value="harbour">Harbour</option>
 *   </cm-tag-input>
 */
export class CmTagInput extends LitElement {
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
    allowCustom: { type: Boolean, attribute: 'allow-custom', reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    open: { state: true },
    activeIndex: { state: true },
    query: { state: true },
  };

  declare name: string;
  declare value: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare placeholder: string;
  declare empty: string;
  declare allowCustom: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare open: boolean;
  declare activeIndex: number;
  declare query: string;

  private internals?: ElementInternals;
  private readonly panelId = nextId('cm-tag-input');
  private readonly inputId = nextId('cm-tag-input-control');
  private defaultValue = '';
  private initialized = false;
  private optionList: TagOption[] = [];

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.ariaLabel = null;
    this.placeholder = 'Add a tag';
    this.empty = 'No matches.';
    this.allowCustom = false;
    this.disabled = false;
    this.required = false;
    this.open = false;
    this.activeIndex = -1;
    this.query = '';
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
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      inline-size: 100%;
      min-block-size: var(--cm-control-height);
      margin: 0;
      padding-block: 5px;
      padding-inline: 8px;
      border: var(--cm-border) solid var(--cm-tone-fg);
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 500;
      line-height: 1.2;
      cursor: text;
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

    .control.is-disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .tag {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-block-size: 30px;
      max-inline-size: 100%;
      padding-inline-start: 8px;
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-size: 0.75rem;
      font-weight: 650;
      line-height: 1.2;
    }

    .tag-label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .remove {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 26px;
      block-size: 26px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 12px;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition: background-color var(--cm-dur-fast) var(--cm-ease);
    }

    .remove:hover:not(:disabled) {
      background: color-mix(in srgb, currentColor, transparent 82%);
    }

    .remove:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: -3px;
    }

    .remove:disabled {
      cursor: not-allowed;
    }

    .input {
      box-sizing: border-box;
      flex: 1 1 110px;
      min-inline-size: 88px;
      block-size: 32px;
      margin: 0;
      padding-block: 0;
      padding-inline: 4px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 500;
      line-height: 1.2;
      outline: none;
      appearance: none;
    }

    .input::placeholder {
      color: var(--cm-tone-muted);
      opacity: 1;
    }

    .input:disabled {
      cursor: not-allowed;
    }

    .options-source {
      display: none;
    }

    .panel {
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      z-index: 900;
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-inline-size: 180px;
      max-inline-size: min(420px, calc(100vw - 16px));
      max-block-size: min(320px, calc(100dvh - 16px));
      margin: 0;
      padding: 4px;
      border: var(--cm-select-edge) solid var(--cm-tone-fg);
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
      min-block-size: 44px;
      margin: 0;
      padding-block: 0;
      padding-inline: 12px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-sans);
      font-size: 0.875rem;
      font-weight: 600;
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
      .control:focus-within {
        outline-color: Highlight;
      }

      .option.is-active {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .control,
      .remove {
        transition: none;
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

  protected override firstUpdated(): void {
    this.syncOptions(true);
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
    if (changed.has('activeIndex') && this.open && this.activeIndex >= 0) {
      this.panel?.querySelector<HTMLElement>(`[data-index="${this.activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  }

  private get input(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]') ?? null;
  }

  private get control(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="control"]') ?? null;
  }

  private get panel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="panel"]') ?? null;
  }

  private get optionsSlot(): HTMLSlotElement | null {
    return this.shadowRoot?.querySelector<HTMLSlotElement>('slot.options-source') ?? null;
  }

  private get values(): string[] {
    return splitTagValues(this.value);
  }

  private labelFor(value: string): string {
    return this.optionList.find((option) => option.value === value)?.label ?? value;
  }

  private readOptions(): TagOption[] {
    const assigned = this.optionsSlot?.assignedElements({ flatten: true }) ?? [];
    const entries: HTMLOptionElement[] = [];
    for (const element of assigned) {
      if (element instanceof HTMLOptionElement) {
        entries.push(element);
      } else if (element instanceof HTMLOptGroupElement) {
        entries.push(...Array.from(element.querySelectorAll('option')));
      }
    }
    return entries.map((option) => ({
      value: option.value,
      label: (option.label || option.textContent || '').trim(),
      disabled: option.disabled,
    }));
  }

  private syncOptions(initial = false): void {
    this.optionList = this.readOptions();
    if (!this.initialized || initial) {
      this.initialized = true;
      this.defaultValue = this.value;
      this.syncFormValue();
    }
    this.requestUpdate();
  }

  private normalizeText(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .trim();
  }

  private visibleIndices(): number[] {
    const query = this.normalizeText(this.query);
    const indices: number[] = [];
    this.optionList.forEach((option, index) => {
      const haystack = `${option.label} ${option.value}`;
      if (!query || this.normalizeText(haystack).includes(query)) indices.push(index);
    });
    return indices;
  }

  private enabledVisibleIndices(): number[] {
    return this.visibleIndices().filter((index) => !this.optionList[index]!.disabled);
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.disabled ? null : this.value);
  }

  private validate(): boolean {
    const anchor = this.input ?? undefined;
    if (!this.internals) return true;
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
      valid = false;
    } else if (this.required && this.values.length === 0) {
      this.internals.setValidity({ valueMissing: true }, 'Please add at least one tag.', anchor);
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
    this.query = '';
    this.activeIndex = -1;
    this.close(false);
    this.validate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private setValues(next: string[], emitEvents: boolean): void {
    const normalized = joinTagValues(splitTagValues(joinTagValues(next)));
    const changed = normalized !== this.value;
    this.value = normalized;
    this.syncFormValue();
    this.validate();
    if (emitEvents && changed) {
      emit(this, 'cm-tag-change', { value: this.value, values: this.values });
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private openPanel(edge: 'first' | 'last' | 'none' = 'none'): void {
    if (this.disabled) return;
    const enabled = this.enabledVisibleIndices();
    if (!enabled.length || edge === 'none') {
      this.activeIndex = -1;
    } else {
      this.activeIndex = edge === 'first' ? enabled[0]! : enabled[enabled.length - 1]!;
    }
    this.open = true;
  }

  show(): void {
    if (this.disabled) return;
    this.openPanel('first');
    this.input?.focus();
  }

  close(refocus = false): void {
    if (!this.open && !this.query) return;
    this.open = false;
    this.query = '';
    this.activeIndex = -1;
    if (refocus) this.input?.focus();
  }

  private moveActive(delta: number): void {
    const enabled = this.enabledVisibleIndices();
    if (!enabled.length) {
      this.activeIndex = -1;
      return;
    }
    const current = enabled.indexOf(this.activeIndex);
    const nextPos =
      current < 0 ? (delta > 0 ? 0 : enabled.length - 1) : (current + delta + enabled.length) % enabled.length;
    this.activeIndex = enabled[nextPos]!;
  }

  private setActiveEdge(edge: 'first' | 'last'): void {
    const enabled = this.enabledVisibleIndices();
    if (!enabled.length) return;
    this.activeIndex = edge === 'first' ? enabled[0]! : enabled[enabled.length - 1]!;
  }

  private toggleIndex(index: number): void {
    const option = this.optionList[index];
    if (!option || option.disabled) return;
    const current = this.values;
    const next = current.includes(option.value)
      ? current.filter((value) => value !== option.value)
      : [...current, option.value];
    this.query = '';
    this.activeIndex = index;
    this.setValues(next, true);
  }

  private addFromQuery(raw: string): boolean {
    const text = raw.trim();
    if (!text) return false;
    const match = this.optionList.find(
      (option) => option.value.toLowerCase() === text.toLowerCase() || option.label.toLowerCase() === text.toLowerCase(),
    );
    let value: string;
    if (match) {
      if (match.disabled) return false;
      value = match.value;
    } else if (this.allowCustom) {
      value = text;
    } else {
      return false;
    }
    const current = this.values;
    if (current.includes(value)) {
      this.query = '';
      return false;
    }
    this.query = '';
    this.setValues([...current, value], true);
    return true;
  }

  private removeValue(value: string): void {
    const current = this.values;
    if (!current.includes(value)) return;
    this.setValues(
      current.filter((item) => item !== value),
      true,
    );
    this.input?.focus();
  }

  private onRemoveClick = (event: MouseEvent, value: string): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled) return;
    this.removeValue(value);
  };

  private onInput = (): void => {
    const input = this.input;
    if (!input) return;
    this.query = input.value;
    const enabled = this.enabledVisibleIndices();
    this.activeIndex = enabled[0] ?? -1;
    if (!this.open && this.optionList.length) this.open = true;
    else this.requestUpdate();
  };

  private onInputKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (this.open) this.moveActive(1);
        else this.openPanel('first');
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (this.open) this.moveActive(-1);
        else this.openPanel('last');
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
      case 'Enter':
        if (this.open && this.activeIndex >= 0) {
          event.preventDefault();
          this.toggleIndex(this.activeIndex);
        } else if (this.query.trim()) {
          event.preventDefault();
          this.addFromQuery(this.query);
        } else if (!this.open && this.optionList.length) {
          event.preventDefault();
          this.openPanel('first');
        }
        return;
      case ',':
        event.preventDefault();
        this.addFromQuery(this.query);
        return;
      case 'Backspace':
        if (!this.query && this.values.length) {
          event.preventDefault();
          const current = this.values;
          this.setValues(current.slice(0, -1), true);
        }
        return;
      case 'Escape':
        if (this.open || this.query) {
          event.preventDefault();
          this.close(true);
        }
        return;
      case 'Tab':
        if (this.open) this.close(false);
        return;
    }
  };

  private onControlClick = (): void => {
    if (this.disabled) return;
    this.input?.focus();
    if (!this.open && this.optionList.length) this.openPanel('none');
  };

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
    const anchor = this.control;
    if (!panel || !anchor || panel.hidden) return;

    const rect = anchor.getBoundingClientRect();
    const margin = 8;
    panel.style.minWidth = `${Math.max(180, Math.min(rect.width, window.innerWidth - margin * 2))}px`;

    const panelRect = panel.getBoundingClientRect();
    const width = panelRect.width || Math.max(180, rect.width);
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
    if (!this.open && !this.query) return;
    if (!event.composedPath().includes(this)) this.close(false);
  };

  private onDocumentFocusIn = (event: Event): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) this.close(false);
  };

  private onPanelMouseDown = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private onPanelClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    const row = target?.closest<HTMLElement>('[data-index]');
    if (!row) return;
    const index = Number(row.dataset.index);
    if (Number.isInteger(index)) this.toggleIndex(index);
  };

  private onSlotChange = (): void => {
    this.syncOptions(!this.initialized);
  };

  override render() {
    const values = this.values;
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const visible = this.visibleIndices();
    const activeId = this.open && this.activeIndex >= 0 ? `${this.panelId}-opt-${this.activeIndex}` : undefined;

    return html`
      <div part="field" class="field">
        ${this.label
          ? html`<label part="label" class="label" for=${this.inputId}>
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </label>`
          : ''}
        <div
          part="control"
          class="control ${this.error ? 'has-error' : ''} ${this.disabled ? 'is-disabled' : ''}"
          @click=${this.onControlClick}
        >
          ${values.map((value) => {
            const label = this.labelFor(value);
            return html`<span part="tag" class="tag">
              <span class="tag-label">${label}</span>
              <button
                part="remove"
                class="remove"
                type="button"
                aria-label=${`Remove ${label}`}
                ?disabled=${this.disabled}
                @click=${(event: MouseEvent) => this.onRemoveClick(event, value)}
              >
                ${icon('x', 2.6)}
              </button>
            </span>`;
          })}
          <input
            id=${this.inputId}
            part="input"
            class="input"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded=${String(this.open)}
            aria-controls=${this.panelId}
            aria-activedescendant=${ifDefined(activeId)}
            aria-label=${ifDefined(this.ariaLabel || undefined)}
            aria-invalid=${this.error ? 'true' : 'false'}
            aria-required=${this.required ? 'true' : 'false'}
            aria-describedby=${ifDefined(describedBy)}
            placeholder=${ifDefined(values.length ? undefined : this.placeholder || undefined)}
            .value=${this.query}
            ?disabled=${this.disabled}
            @input=${this.onInput}
            @keydown=${this.onInputKeydown}
          />
        </div>
        <slot class="options-source" @slotchange=${this.onSlotChange}></slot>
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
          aria-multiselectable="true"
          aria-label=${ifDefined(this.label || this.ariaLabel || 'Options')}
          popover="manual"
          ?hidden=${!this.open}
          @mousedown=${this.onPanelMouseDown}
          @click=${this.onPanelClick}
        >
          ${visible.length
            ? visible.map((index) => {
                const option = this.optionList[index]!;
                const selected = values.includes(option.value);
                return html`
                  <div
                    part="option"
                    class="option ${index === this.activeIndex ? 'is-active' : ''}"
                    id=${`${this.panelId}-opt-${index}`}
                    role="option"
                    aria-selected=${String(selected)}
                    aria-disabled=${String(option.disabled)}
                    data-index=${index}
                    data-value=${option.value}
                  >
                    <span>${option.label}</span>
                    <span class="option-check" aria-hidden="true">${icon('check', 2.6)}</span>
                  </div>
                `;
              })
            : html`<p part="empty" class="empty">${this.empty}</p>`}
        </div>
      </div>
    `;
  }
}

defineElement('cm-tag-input', CmTagInput);

declare global {
  interface HTMLElementTagNameMap {
    'cm-tag-input': CmTagInput;
  }
}
