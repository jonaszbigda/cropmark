import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { clamp, defineElement, icon, nextId } from '../internal/ui.js';

interface ComboOption {
  value: string;
  label: string;
  disabled: boolean;
}

/**
 * `<cm-combobox>` — a form-associated, editable single-select combobox.
 *
 * Markup:
 *   <cm-combobox label="Stage" name="stage" placeholder="Search stages">
 *     <option value="main">Main Stage</option>
 *     <option value="harbour">Harbour</option>
 *   </cm-combobox>
 *
 * Native `<option>` children are the source of truth. Typing filters the
 * top-layer listbox; Arrow keys move the active option; Enter selects it.
 * Add `allow-custom` to submit typed text that does not match an option.
 */
export class CmCombobox extends LitElement {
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
    inputText: { state: true },
    filterQuery: { state: true },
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
  declare inputText: string;
  declare filterQuery: string | null;

  private internals?: ElementInternals;
  private readonly panelId = nextId('cm-combobox');
  private readonly inputId = nextId('cm-combobox-input');
  private defaultValue = '';
  private initialized = false;
  private optionList: ComboOption[] = [];
  private lastCommittedValue = '';

  constructor() {
    super();
    this.name = '';
    this.value = '';
    this.ariaLabel = null;
    this.placeholder = 'Search options';
    this.empty = 'No matches.';
    this.allowCustom = false;
    this.disabled = false;
    this.required = false;
    this.open = false;
    this.activeIndex = -1;
    this.inputText = '';
    this.filterQuery = null;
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

    .control-wrap {
      position: relative;
      display: flex;
      align-items: center;
      min-width: 0;
    }

    .control {
      box-sizing: border-box;
      inline-size: 100%;
      min-block-size: var(--cm-control-height);
      margin: 0;
      padding-block: 0;
      padding-inline: 14px 40px;
      border: var(--cm-border) solid var(--cm-tone-fg);
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 500;
      line-height: 1.2;
      appearance: none;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease);
    }

    .control::placeholder {
      color: var(--cm-tone-muted);
      opacity: 1;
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

    .chev {
      position: absolute;
      inset-inline-end: 12px;
      inset-block-start: 50%;
      display: inline-grid;
      place-items: center;
      flex: none;
      color: var(--cm-tone-fg);
      font-size: 16px;
      pointer-events: none;
      transform: translateY(-50%);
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
      min-inline-size: 160px;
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
      padding: 0 12px;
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

  protected override firstUpdated(): void {
    this.syncOptions(true);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') && !changed.has('inputText')) {
      this.restoreInputFromValue();
      if (!this.open) this.filterQuery = null;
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

  private get input(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>('[part="control"]') ?? null;
  }

  private get panel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="panel"]') ?? null;
  }

  private get optionsSlot(): HTMLSlotElement | null {
    return this.shadowRoot?.querySelector<HTMLSlotElement>('slot.options-source') ?? null;
  }

  private readOptions(): ComboOption[] {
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
      if (!this.value) {
        const selected = this.optionList.find((option) => option.disabled === false && option.label === this.inputText);
        if (selected) this.value = selected.value;
      }
      this.defaultValue = this.value;
      this.lastCommittedValue = this.value;
      this.restoreInputFromValue();
      this.syncFormValue();
    }
    this.requestUpdate();
  }

  private restoreInputFromValue(): void {
    const selected = this.optionList.find((option) => option.value === this.value);
    this.inputText = selected ? selected.label : this.value;
  }

  private normalizeText(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .trim();
  }

  private visibleIndices(): number[] {
    const query = this.filterQuery === null ? '' : this.normalizeText(this.filterQuery);
    const indices: number[] = [];
    this.optionList.forEach((option, index) => {
      if (!query || this.normalizeText(option.label).includes(query)) indices.push(index);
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
    } else if (this.required && !this.value) {
      this.internals.setValidity(
        { valueMissing: true },
        this.allowCustom ? 'Please enter or select a value.' : 'Please select an option.',
        anchor,
      );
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
    this.lastCommittedValue = this.defaultValue;
    this.filterQuery = null;
    this.restoreInputFromValue();
    this.close(false);
    this.validate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private openPanel(edge: 'selected' | 'first' | 'last' | 'none' = 'selected'): void {
    if (this.disabled) return;
    this.filterQuery = null;
    if (!this.enabledVisibleIndices().length) {
      this.activeIndex = -1;
    } else if (edge === 'none') {
      this.activeIndex = -1;
    } else {
      const enabled = this.enabledVisibleIndices();
      if (edge === 'selected') {
        const selected = enabled.find((index) => this.optionList[index]!.value === this.value);
        this.activeIndex = selected ?? enabled[0]!;
      } else {
        this.activeIndex = edge === 'first' ? enabled[0]! : enabled[enabled.length - 1]!;
      }
    }
    this.open = true;
  }

  async show(): Promise<void> {
    if (this.disabled) return;
    this.openPanel('none');
    await this.updateComplete;
    this.position();
    this.input?.focus();
  }

  close(refocus = false): void {
    if (!this.open) return;
    this.open = false;
    this.filterQuery = null;
    this.activeIndex = -1;
    this.restoreInputFromValue();
    if (refocus) this.input?.focus();
  }

  private selectIndex(index: number): void {
    const option = this.optionList[index];
    if (!option || option.disabled) return;
    const changed = this.value !== option.value;
    this.value = option.value;
    this.inputText = option.label;
    this.filterQuery = null;
    this.open = false;
    this.activeIndex = -1;
    this.lastCommittedValue = this.value;
    this.syncFormValue();
    this.validate();
    if (changed) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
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
    const trigger = this.input;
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

  private onControlInput = (): void => {
    const input = this.input;
    if (!input) return;
    this.inputText = input.value;
    if (this.allowCustom) {
      const changed = this.value !== input.value;
      this.value = input.value;
      this.syncFormValue();
      this.validate();
      if (changed) this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    } else {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
    if (this.disabled) return;
    this.filterQuery = input.value;
    const enabled = this.enabledVisibleIndices();
    this.activeIndex = enabled[0] ?? -1;
    if (!this.open) this.open = true;
    else this.requestUpdate();
  };

  private onControlChange = (): void => {
    if (this.allowCustom && this.value !== this.lastCommittedValue) {
      this.lastCommittedValue = this.value;
      this.validate();
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  };

  private onControlClick = (): void => {
    if (this.disabled) return;
    if (!this.open) this.openPanel('none');
  };

  private onControlKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (event.altKey) {
          this.openPanel('none');
        } else if (this.open) {
          this.moveActive(1);
        } else {
          this.openPanel('selected');
        }
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (event.altKey) {
          this.close(false);
        } else if (this.open) {
          this.moveActive(-1);
        } else {
          const hasSelected = this.optionList.some((option) => option.value === this.value && !option.disabled);
          this.openPanel(hasSelected ? 'selected' : 'last');
        }
        return;
      case 'Enter':
        if (this.open) {
          event.preventDefault();
          if (this.activeIndex >= 0) {
            this.selectIndex(this.activeIndex);
          } else if (this.allowCustom) {
            this.lastCommittedValue = this.value;
            this.close(true);
            this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
          }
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

  private onSlotChange = (): void => {
    this.syncOptions(!this.initialized);
  };

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const visible = this.visibleIndices();
    const activeId =
      this.open && this.activeIndex >= 0 ? `${this.panelId}-opt-${this.activeIndex}` : undefined;

    return html`
      <div part="field" class="field">
        ${this.label
          ? html`<label part="label" class="label" for=${this.inputId}>
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </label>`
          : ''}
        <div class="control-wrap">
          <input
            id=${this.inputId}
            part="control"
            class="control ${this.error ? 'has-error' : ''}"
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
            placeholder=${ifDefined(this.placeholder || undefined)}
            .value=${this.inputText}
            ?disabled=${this.disabled}
            @input=${this.onControlInput}
            @change=${this.onControlChange}
            @click=${this.onControlClick}
            @keydown=${this.onControlKeydown}
          />
          <span part="chevron" class="chev" aria-hidden="true">
            ${icon(this.open ? 'chevron-up' : 'chevron-down', 2.25)}
          </span>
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
          aria-label=${ifDefined(this.label || this.ariaLabel || 'Options')}
          popover="manual"
          ?hidden=${!this.open}
          @mousedown=${this.onPanelMouseDown}
          @click=${this.onPanelClick}
        >
          ${visible.length
            ? visible.map((index) => {
                const option = this.optionList[index]!;
                return html`
                  <div
                    part="option"
                    class="option ${index === this.activeIndex ? 'is-active' : ''}"
                    id=${`${this.panelId}-opt-${index}`}
                    role="option"
                    aria-selected=${String(option.value === this.value)}
                    aria-disabled=${String(option.disabled)}
                    data-index=${index}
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

defineElement('cm-combobox', CmCombobox);

declare global {
  interface HTMLElementTagNameMap {
    'cm-combobox': CmCombobox;
  }
}
