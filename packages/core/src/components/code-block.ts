import { LitElement, css, html, type PropertyValues } from 'lit';
import { defineElement, emit, icon } from '../internal/ui.js';

/**
 * `<cm-code-block>` — a flat, square code panel with an optional copy action.
 *
 * Set `code` as a property or attribute. The component deliberately does not
 * ship a syntax highlighter; the monospaced source stays readable in every
 * tone.
 *
 *   <cm-code-block label="HTML" line-numbers></cm-code-block>
 *   <script type="module">
 *     document.querySelector('cm-code-block').code = '<cm-tile>…</cm-tile>';
 *   </script>
 */
export class CmCodeBlock extends LitElement {
  static properties = {
    code: { type: String },
    label: { type: String, reflect: true },
    lineNumbers: { type: Boolean, attribute: 'line-numbers', reflect: true },
    noCopy: { type: Boolean, attribute: 'no-copy', reflect: true },
    copied: { state: true },
  };

  declare code: string;
  declare label: string;
  declare lineNumbers: boolean;
  declare noCopy: boolean;
  declare copied: boolean;

  private copyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.code = '';
    this.label = 'Code';
    this.lineNumbers = false;
    this.noCopy = false;
    this.copied = false;
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      color: var(--cm-tone-fg);
      font-family: var(--cm-font-sans);
    }

    .frame {
      box-sizing: border-box;
      min-inline-size: 0;
      border: var(--cm-code-block-edge, 2px) solid var(--cm-tone-fg);
      border-radius: 0;
      overflow: hidden;
      background: var(--cm-gradient, none) var(--cm-code-block-bg, var(--cm-tone-quiet));
      color: var(--cm-code-block-fg, var(--cm-tone-quiet-fg));
    }

    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-block-size: 42px;
      padding-block: 5px;
      padding-inline: 14px 6px;
      border-block-end: 1px solid color-mix(in srgb, currentColor, transparent 72%);
    }

    .label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-inline-size: 0;
      color: currentColor;
      font-size: 0.625rem;
      font-weight: 650;
      line-height: 1.2;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .label-icon {
      display: inline-grid;
      place-items: center;
      flex: none;
      font-size: 14px;
      color: var(--cm-tone-fg);
    }

    .copy {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      flex: none;
      min-block-size: 30px;
      margin: 0;
      padding: 0 10px;
      border: var(--cm-border) solid var(--cm-tone-strong);
      border-radius: 0;
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.625rem;
      font-weight: 650;
      line-height: 1;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease);
    }

    .copy:hover:not(:disabled) {
      border-color: currentColor;
      background: transparent;
      color: currentColor;
    }

    .copy:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .copy[data-copied] {
      border-color: var(--cm-tone-strong);
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
    }

    .copy-icon {
      display: inline-grid;
      place-items: center;
      font-size: 13px;
    }

    .scroller {
      min-inline-size: 0;
      overflow-x: auto;
      overscroll-behavior-x: contain;
    }

    pre {
      margin: 0;
      padding: 16px 18px 18px;
      background: transparent;
      color: inherit;
      font-family: var(--cm-font-mono);
      font-size: 0.8125rem;
      line-height: 1.7;
      tab-size: 2;
      white-space: pre;
    }

    pre:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: -3px;
    }

    code {
      font-family: inherit;
      white-space: inherit;
    }

    .lines {
      display: grid;
      gap: 0;
      min-inline-size: max-content;
    }

    .line {
      display: grid;
      grid-template-columns: 2.5em minmax(0, 1fr);
      min-inline-size: 100%;
    }

    .line-no {
      color: color-mix(in srgb, currentColor, transparent 48%);
      text-align: end;
      padding-inline-end: 14px;
      user-select: none;
      font-variant-numeric: tabular-nums;
    }

    .line-text {
      white-space: pre;
    }

    @media (forced-colors: active) {
      .copy {
        border-color: ButtonText;
      }

      .copy:focus-visible,
      pre:focus-visible {
        outline-color: Highlight;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .copy {
        transition: none;
      }
    }
  `;

  private get text(): string {
    return this.code ?? '';
  }

  private async writeClipboard(text: string): Promise<boolean> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* Fall through to the legacy path. */
    }

    if (typeof document === 'undefined') return false;
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  async copy(): Promise<boolean> {
    const text = this.text;
    if (!text) return false;
    const ok = await this.writeClipboard(text);
    this.copied = ok;
    if (this.copyTimer) clearTimeout(this.copyTimer);
    if (ok) {
      this.copyTimer = setTimeout(() => {
        this.copied = false;
      }, 1600);
    }
    emit(this, 'cm-code-copy', { code: text, copied: ok });
    return ok;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.copyTimer) clearTimeout(this.copyTimer);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('code') && this.copied) this.copied = false;
  }

  private renderSource() {
    if (!this.lineNumbers) return this.text || ' ';
    const lines = this.text.replace(/\n$/, '').split('\n');
    return html`<span class="lines">${lines.map(
      (line, index) => html`<span class="line"><span class="line-no" aria-hidden="true">${index + 1}</span><span class="line-text">${line.length ? line : ' '}</span></span>`,
    )}</span>`;
  }

  override render() {
    const copyLabel = this.copied ? 'Copied' : 'Copy';
    return html`
      <div part="frame" class="frame">
        <div part="bar" class="bar">
          <span part="label" class="label">
            <span class="label-icon" aria-hidden="true">${icon('code', 2.25)}</span>
            <span>${this.label || 'Code'}</span>
          </span>
          ${this.noCopy
            ? ''
            : html`<button
                part="copy"
                class="copy"
                type="button"
                ?data-copied=${this.copied}
                aria-label=${this.copied ? 'Code copied' : 'Copy code'}
                @click=${() => void this.copy()}
              >
                <span class="copy-icon" aria-hidden="true">${icon(this.copied ? 'check' : 'copy', 2.4)}</span>
                <span class="copy-text" aria-live="polite">${copyLabel}</span>
              </button>`}
        </div>
        <div part="scroller" class="scroller">
          <pre part="pre" tabindex="0"><code part="code" class="code">${this.renderSource()}</code></pre>
        </div>
      </div>
    `;
  }
}

defineElement('cm-code-block', CmCodeBlock);

declare global {
  interface HTMLElementTagNameMap {
    'cm-code-block': CmCodeBlock;
  }
}
