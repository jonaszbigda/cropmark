import { LitElement, css, html, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineElement, icon, nextId } from '../internal/ui.js';

/**
 * `<cm-file-upload>` — a form-associated file picker and dropzone.
 *
 * Markup:
 *   <cm-file-upload label="Press kit" name="press" accept="image/*,.pdf" multiple></cm-file-upload>
 *
 * The native file input covers the dropzone so click, keyboard and drag/drop
 * all work; selected files are shown in a removable list and submitted as
 * File entries under the field name.
 */
export class CmFileUpload extends LitElement {
  static formAssociated = true;

  static properties = {
    name: { type: String, reflect: true },
    label: { type: String, reflect: true },
    ariaLabel: { type: String, attribute: 'aria-label', reflect: true },
    hint: { type: String, reflect: true },
    error: { type: String, reflect: true },
    accept: { type: String, reflect: true },
    multiple: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    files: { state: true },
    dragging: { state: true },
  };

  declare name: string;
  declare label?: string;
  declare ariaLabel: string | null;
  declare hint?: string;
  declare error?: string;
  declare accept?: string;
  declare multiple: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare files: File[];
  declare dragging: boolean;

  private internals?: ElementInternals;
  private readonly inputId = nextId('cm-file-upload');
  private draggingDepth = 0;

  constructor() {
    super();
    this.name = '';
    this.ariaLabel = null;
    this.multiple = false;
    this.disabled = false;
    this.required = false;
    this.files = [];
    this.dragging = false;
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

    .dropzone {
      box-sizing: border-box;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 9px;
      min-block-size: 112px;
      padding: 16px;
      border: var(--cm-border) solid var(--cm-tone-fg);
      border-radius: 0;
      background: transparent;
      color: var(--cm-tone-fg);
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        border-color var(--cm-dur-fast) var(--cm-ease);
    }

    .dropzone:hover:not(.is-disabled),
    .dropzone.is-dragging:not(.is-disabled) {
      background: color-mix(in srgb, var(--cm-tone-bg), var(--cm-tone-fg) 5%);
    }

    .dropzone.is-dragging:not(.is-disabled) {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
    }

    .dropzone:focus-within {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: 2px;
      background: var(--cm-tone-bg);
    }

    .dropzone.has-error {
      border-color: var(--cm-danger);
    }

    .dropzone.is-disabled {
      border-color: var(--cm-tone-muted);
      color: var(--cm-tone-muted);
      cursor: not-allowed;
    }

    .dropzone.is-disabled .trigger {
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
    }

    .prompt {
      display: block;
      padding-inline-end: 24px;
      font-family: var(--cm-font-sans);
      font-size: 0.9375rem;
      font-weight: 560;
      line-height: 1.35;
    }

    .trigger {
      display: inline-block;
      padding: 8px 10px;
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.6875rem;
      font-weight: 650;
      line-height: 1;
      letter-spacing: 0.07em;
      text-transform: uppercase;
    }

    .meta {
      color: var(--cm-tone-muted);
      font-family: var(--cm-font-sans);
      font-size: 0.75rem;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .input {
      position: absolute;
      inset: 0;
      z-index: 2;
      inline-size: 100%;
      block-size: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      opacity: 0;
      cursor: pointer;
    }

    .input:disabled {
      cursor: not-allowed;
    }

    .input:focus {
      outline: none;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
    }

    .list[hidden] {
      display: none !important;
    }

    .item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-block-size: 44px;
      padding-inline-start: 12px;
      background: var(--cm-tone-quiet);
      color: var(--cm-tone-quiet-fg);
      font-family: var(--cm-font-sans);
      font-size: 0.8125rem;
      line-height: 1.3;
    }

    .file {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 4px 8px;
      min-inline-size: 0;
    }

    .filename {
      min-inline-size: 0;
      overflow: hidden;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .filesize {
      flex: none;
      color: var(--cm-tone-muted);
      font-size: 0.75rem;
      font-variant-numeric: tabular-nums;
    }

    .item .filesize {
      color: var(--cm-tone-muted);
    }

    .remove {
      box-sizing: border-box;
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 44px;
      block-size: 44px;
      margin: 0;
      padding: 0;
      border: var(--cm-border) solid transparent;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font-size: 14px;
      cursor: pointer;
      appearance: none;
      transition:
        background-color var(--cm-dur-fast) var(--cm-ease),
        color var(--cm-dur-fast) var(--cm-ease);
      -webkit-tap-highlight-color: transparent;
    }

    .remove:hover:not(:disabled) {
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
    }

    .remove:focus-visible {
      outline: var(--cm-border) solid var(--cm-tone-focus);
      outline-offset: -2px;
    }

    .remove:disabled {
      opacity: 0.35;
      cursor: not-allowed;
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

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('name') || changed.has('disabled')) this.syncFormValue();
    if (changed.has('files') || changed.has('error') || changed.has('required') || changed.has('disabled')) this.validate();
    if (changed.has('files')) this.syncFormValue();
  }

  private get input(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]') ?? null;
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) {
      const value = bytes / 1024;
      return `${value < 10 ? value.toFixed(1) : Math.round(value)} kB`;
    }
    const value = bytes / (1024 * 1024);
    return `${value < 10 ? value.toFixed(1) : Math.round(value)} MB`;
  }

  private formatAccept(accept: string | undefined): string {
    if (!accept || !accept.trim()) return 'Any file type';
    return accept.trim();
  }

  private matchesAccept(file: File): boolean {
    if (!this.accept || !this.accept.trim()) return true;
    return this.accept
      .split(',')
      .map((token) => token.trim().toLowerCase())
      .filter(Boolean)
      .some((token) => {
        if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token);
        if (token.endsWith('/*')) return file.type.toLowerCase().startsWith(token.slice(0, -1));
        return file.type.toLowerCase() === token;
      });
  }

  private syncFormValue(): void {
    if (!this.internals) return;
    if (this.disabled || this.files.length === 0) {
      this.internals.setFormValue(null);
      return;
    }
    const data = new FormData();
    const key = this.name || 'file';
    for (const file of this.files) data.append(key, file, file.name);
    this.internals.setFormValue(data);
  }

  private validate(): boolean {
    const anchor = this.input ?? undefined;
    if (!this.internals) return true;
    let valid = true;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
      valid = false;
    } else if (this.required && this.files.length === 0) {
      this.internals.setValidity(
        { valueMissing: true },
        this.multiple ? 'Please choose at least one file.' : 'Please choose a file.',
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
    this.files = [];
    this.dragging = false;
    this.draggingDepth = 0;
    const input = this.input;
    if (input) input.value = '';
    this.syncFormValue();
    this.validate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (state instanceof File) {
      this.files = [state];
    }
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private reportChange(emitEvents: boolean): void {
    this.syncFormValue();
    this.validate();
    if (emitEvents) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  addFiles(incoming: File[]): void {
    if (this.disabled || incoming.length === 0) return;
    const accepted = incoming.filter((file) => this.matchesAccept(file));
    if (accepted.length === 0) return;
    let next: File[];
    if (this.multiple) {
      next = [...this.files];
      for (const file of accepted) {
        const exists = next.some(
          (item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified,
        );
        if (!exists) next.push(file);
      }
    } else {
      next = accepted.slice(0, 1);
    }
    if (next.length === this.files.length && next.every((file, index) => file === this.files[index])) return;
    this.files = next;
    const input = this.input;
    if (input) input.value = '';
    this.reportChange(true);
  }

  clear(): void {
    if (this.files.length === 0) return;
    this.files = [];
    const input = this.input;
    if (input) input.value = '';
    this.reportChange(false);
  }

  private onInputChange = (): void => {
    const input = this.input;
    if (!input) return;
    const selected = Array.from(input.files ?? []);
    this.addFiles(selected);
    input.value = '';
  };

  private onRemoveClick = (event: MouseEvent): void => {
    if (this.disabled) return;
    const button = (event.currentTarget as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!button) return;
    const index = Number(button.dataset.index);
    if (!Number.isInteger(index)) return;
    this.files = this.files.filter((_, itemIndex) => itemIndex !== index);
    const input = this.input;
    if (input) input.value = '';
    this.reportChange(true);
    void this.updateComplete.then(() => this.input?.focus());
  };

  private onDragEnter = (event: DragEvent): void => {
    if (this.disabled) return;
    event.preventDefault();
    this.draggingDepth += 1;
    this.dragging = true;
  };

  private onDragOver = (event: DragEvent): void => {
    if (this.disabled) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dragging = true;
  };

  private onDragLeave = (event: DragEvent): void => {
    if (this.disabled) return;
    this.draggingDepth = Math.max(0, this.draggingDepth - 1);
    const next = event.relatedTarget as Node | null;
    const current = event.currentTarget as HTMLElement | null;
    if (this.draggingDepth === 0 && (!next || !current?.contains(next))) {
      this.dragging = false;
      this.draggingDepth = 0;
    }
  };

  private onDrop = (event: DragEvent): void => {
    if (this.disabled) return;
    event.preventDefault();
    this.dragging = false;
    this.draggingDepth = 0;
    const dropped = Array.from(event.dataTransfer?.files ?? []);
    this.addFiles(dropped);
  };

  override render() {
    const describedBy = this.error ? 'error' : this.hint ? 'hint' : undefined;
    const prompt = this.multiple
      ? 'Drop files here or choose from your device.'
      : 'Drop a file here or choose from your device.';
    const meta = `${this.formatAccept(this.accept)}${this.multiple ? ' · Multiple' : ''}`;

    return html`
      <div part="field" class="field">
        ${this.label
          ? html`<label part="label" class="label" for=${this.inputId}>
              ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}
            </label>`
          : ''}
        <div
          part="dropzone"
          class="dropzone ${this.error ? 'has-error' : ''} ${this.disabled ? 'is-disabled' : ''} ${this.dragging ? 'is-dragging' : ''}"
          @dragenter=${this.onDragEnter}
          @dragover=${this.onDragOver}
          @dragleave=${this.onDragLeave}
          @drop=${this.onDrop}
        >
          <span part="prompt" class="prompt">${prompt}</span>
          <span part="trigger" class="trigger">${this.multiple ? 'Choose files' : 'Choose file'}</span>
          <span part="meta" class="meta">${meta}</span>
          <input
            id=${this.inputId}
            part="input"
            class="input"
            type="file"
            accept=${ifDefined(this.accept || undefined)}
            aria-label=${ifDefined(this.ariaLabel || undefined)}
            aria-invalid=${this.error ? 'true' : 'false'}
            aria-describedby=${ifDefined(describedBy)}
            ?multiple=${this.multiple}
            ?disabled=${this.disabled}
            ?required=${this.required}
            @change=${this.onInputChange}
          />
        </div>
        <ul part="list" class="list" ?hidden=${this.files.length === 0}>
          ${this.files.map(
            (file, index) => html`
              <li part="item" class="item">
                <span class="file">
                  <span part="filename" class="filename">${file.name}</span>
                  <span part="filesize" class="filesize">${this.formatSize(file.size)}</span>
                </span>
                <button
                  part="remove"
                  class="remove"
                  type="button"
                  data-index=${index}
                  aria-label=${`Remove ${file.name}`}
                  ?disabled=${this.disabled}
                  @click=${this.onRemoveClick}
                >
                  ${icon('x', 2.25)}
                </button>
              </li>
            `,
          )}
        </ul>
        ${this.error
          ? html`<p part="error" id="error" class="error" role="alert">
              <span class="error-icon" aria-hidden="true">${icon('alert', 2.25)}</span>
              <span>${this.error}</span>
            </p>`
          : this.hint
            ? html`<p part="hint" id="hint" class="hint">${this.hint}</p>`
            : ''}
      </div>
    `;
  }
}

defineElement('cm-file-upload', CmFileUpload);

declare global {
  interface HTMLElementTagNameMap {
    'cm-file-upload': CmFileUpload;
  }
}
