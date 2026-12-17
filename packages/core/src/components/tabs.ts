import { LitElement, css, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, emit, nextId } from '../internal/ui.js';

/**
 * `<cm-tabs>` — flat segmented tabs.
 *
 * Markup:
 *   <cm-tabs value="one">
 *     <button slot="tab" data-value="one" type="button">One</button>
 *     <button slot="tab" data-value="two" type="button">Two</button>
 *     <section slot="panel" data-value="one">…</section>
 *     <section slot="panel" data-value="two">…</section>
 *   </cm-tabs>
 *
 * The component manages roles, selection, roving tabindex and arrow keys.
 */
export class CmTabs extends LitElement {
  static properties = {
    value: { type: String, reflect: true },
    label: { type: String, reflect: true },
  };

  declare value: string;
  declare label?: string;

  private readonly baseId = nextId('cm-tabs');

  constructor() {
    super();
    this.value = '';
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
    }

    .tablist {
      display: flex;
      flex-wrap: wrap;
      gap: var(--cm-gutter);
    }

    .panels {
      min-width: 0;
    }

    ::slotted([slot="tab"]) {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--cm-space-2);
      min-block-size: 44px;
      margin: 0;
      padding: 0 16px;
      border: 0;
      border-radius: 0;
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
      font-family: var(--cm-font-mono);
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      text-decoration: none;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
    }

    ::slotted([slot="tab"]:hover) {
      background: color-mix(in srgb, var(--cm-tone-quiet), var(--cm-tone-fg) 10%);
    }

    ::slotted([slot="tab"][aria-selected="true"]) {
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
    }

    ::slotted([slot="tab"]:focus-visible) {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    ::slotted([slot="tab"][disabled]),
    ::slotted([slot="tab"][aria-disabled="true"]) {
      opacity: 0.42;
      cursor: not-allowed;
    }

    ::slotted([slot="panel"]) {
      padding-block-start: var(--cm-space-4);
    }

    ::slotted([slot="panel"][hidden]) {
      display: none !important;
    }
  `;

  protected override firstUpdated(): void {
    this.sync();
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('value')) this.applyState();
  }

  private get tabs(): HTMLElement[] {
    return (this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="tab"]')?.assignedElements({ flatten: true }) ??
      []) as HTMLElement[];
  }

  private get panels(): HTMLElement[] {
    return (this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="panel"]')?.assignedElements({ flatten: true }) ??
      []) as HTMLElement[];
  }

  private valueOf(element: HTMLElement, index: number): string {
    return element.dataset.value ?? element.getAttribute('value') ?? `tab-${index + 1}`;
  }

  private isDisabled(element: HTMLElement): boolean {
    return element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';
  }

  private sync(): void {
    const tabs = this.tabs;
    if (!tabs.length) return;
    const values = tabs.map((tab, index) => this.valueOf(tab, index));
    const desired = this.value && values.includes(this.value) ? this.value : values[0]!;
    if (this.value !== desired) {
      this.value = desired;
    }
    this.applyState();
  }

  private applyState(): void {
    const tabs = this.tabs;
    if (!tabs.length) return;
    const values = tabs.map((tab, index) => this.valueOf(tab, index));
    const active = values.includes(this.value) ? this.value : values[0]!;
    const panels = this.panels;
    const panelValues = panels.map((panel, index) => this.valueOf(panel, index));
    const tabIds = new Map<string, string>();
    const panelIds = new Map<string, string>();

    tabs.forEach((tab, index) => {
      const value = values[index]!;
      const tabId = tab.id || `${this.baseId}-tab-${index}`;
      if (!tab.id) tab.id = tabId;
      const panelIndex = panelValues.indexOf(value);
      const panel = panelIndex >= 0 ? panels[panelIndex] : undefined;
      const panelId = panel ? panel.id || `${this.baseId}-panel-${panelIndex}` : '';
      if (panel && !panel.id && panelId) panel.id = panelId;
      tabIds.set(value, tabId);
      if (panelId) panelIds.set(value, panelId);

      const selected = value === active;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected && !this.isDisabled(tab) ? '0' : '-1');
      if (panelId) tab.setAttribute('aria-controls', panelId);
      else tab.removeAttribute('aria-controls');
    });

    panels.forEach((panel, index) => {
      const value = panelValues[index]!;
      const selected = value === active;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('tabindex', '0');
      const tabId = tabIds.get(value);
      if (tabId) panel.setAttribute('aria-labelledby', tabId);
      if (!panel.id) {
        const panelId = panelIds.get(value) || `${this.baseId}-panel-${index}`;
        panel.id = panelId;
      }
      panel.hidden = !selected;
    });
  }

  private select(value: string, focus = false): void {
    if (value === this.value) {
      if (focus) this.focusTab(value);
      return;
    }
    this.value = value;
    this.applyState();
    emit(this, 'cm-tab-change', { value });
    if (focus) this.focusTab(value);
  }

  private focusTab(value: string): void {
    const tab = this.tabs.find((item, index) => this.valueOf(item, index) === value);
    tab?.focus();
  }

  private onSlotChange = (): void => {
    this.sync();
  };

  private onClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const clicked = this.tabs.find((tab) => path.includes(tab));
    if (!clicked || this.isDisabled(clicked)) return;
    event.preventDefault();
    this.select(this.valueOf(clicked, this.tabs.indexOf(clicked)));
  };

  private onKeydown = (event: KeyboardEvent): void => {
    const path = event.composedPath();
    const tabs = this.tabs;
    const current = tabs.findIndex((tab) => path.includes(tab));
    if (current < 0) return;

    const enabled = tabs.map((tab, index) => ({ tab, index })).filter(({ tab }) => !this.isDisabled(tab));
    if (!enabled.length) return;
    const pos = enabled.findIndex(({ index }) => index === current);

    let nextPos: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextPos = (pos + 1) % enabled.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextPos = (pos - 1 + enabled.length) % enabled.length;
        break;
      case 'Home':
        nextPos = 0;
        break;
      case 'End':
        nextPos = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const next = enabled[nextPos]!;
    this.select(this.valueOf(next.tab, next.index), true);
  };

  override render() {
    return html`
      <div class="tabs" part="base" @keydown=${this.onKeydown}>
        <div
          part="tablist"
          class="tablist"
          role="tablist"
          aria-label=${ifDefined(this.label || undefined)}
          @click=${this.onClick}
        >
          <slot name="tab" @slotchange=${this.onSlotChange}></slot>
        </div>
        <div part="panels" class="panels">
          <slot name="panel" @slotchange=${this.onSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

defineElement('cm-tabs', CmTabs);

declare global {
  interface HTMLElementTagNameMap {
    'cm-tabs': CmTabs;
  }
}
