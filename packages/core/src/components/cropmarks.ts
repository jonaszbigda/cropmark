import { LitElement, css, html } from 'lit';
import { defineElement } from '../internal/ui.js';

/**
 * `<cm-cropmarks>` — optional corner crop marks around any block.
 *
 * Crop marks are deliberately absent from every component by default. Wrap a
 * tile, a panel or a composition when a design calls for them:
 *
 *   <cm-cropmarks>
 *     <cm-tile tone="sun">…</cm-tile>
 *   </cm-cropmarks>
 *
 * The four marks sit inside the wrapped block's bounds, so they never spill
 * into a gutter or knock a neighbouring tile out of alignment.
 *
 * Tune with CSS custom properties on the wrapper:
 *   --cm-cropmark-size: 14px
 *   --cm-cropmark-width: 3px
 *   --cm-cropmark-offset: 0px
 *   --cm-cropmark-color: currentColor
 *
 * Show only some corners with a space-separated `corners` attribute:
 *   <cm-cropmarks corners="tl br">…</cm-cropmarks>
 *
 * Add `disabled` to hide the marks without removing the wrapper.
 */
export class CmCropmarks extends LitElement {
  static properties = {
    disabled: { type: Boolean, reflect: true },
    corners: { type: String, reflect: true },
  };

  declare disabled: boolean;
  declare corners?: string;

  constructor() {
    super();
    this.disabled = false;
  }

  static styles = css`
    :host {
      --cm-cropmark-size: 14px;
      --cm-cropmark-width: 3px;
      --cm-cropmark-offset: 0px;
      --cm-cropmark-color: currentColor;
      position: relative;
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .mark {
      position: absolute;
      z-index: 3;
      inline-size: var(--cm-cropmark-size);
      block-size: var(--cm-cropmark-size);
      border: 0 solid var(--cm-cropmark-color);
      pointer-events: none;
    }

    .mark--tl {
      inset-block-start: var(--cm-cropmark-offset);
      inset-inline-start: var(--cm-cropmark-offset);
      border-block-start-width: var(--cm-cropmark-width);
      border-inline-start-width: var(--cm-cropmark-width);
    }

    .mark--tr {
      inset-block-start: var(--cm-cropmark-offset);
      inset-inline-end: var(--cm-cropmark-offset);
      border-block-start-width: var(--cm-cropmark-width);
      border-inline-end-width: var(--cm-cropmark-width);
    }

    .mark--bl {
      inset-block-end: var(--cm-cropmark-offset);
      inset-inline-start: var(--cm-cropmark-offset);
      border-block-end-width: var(--cm-cropmark-width);
      border-inline-start-width: var(--cm-cropmark-width);
    }

    .mark--br {
      inset-block-end: var(--cm-cropmark-offset);
      inset-inline-end: var(--cm-cropmark-offset);
      border-block-end-width: var(--cm-cropmark-width);
      border-inline-end-width: var(--cm-cropmark-width);
    }

    :host([corners]) .mark {
      display: none;
    }

    :host([corners~="tl"]) .mark--tl,
    :host([corners~="tr"]) .mark--tr,
    :host([corners~="bl"]) .mark--bl,
    :host([corners~="br"]) .mark--br {
      display: block;
    }

    :host([corners~="all"]) .mark {
      display: block;
    }

    :host([disabled]) .mark {
      display: none;
    }
  `;

  override render() {
    return html`
      <slot></slot>
      <span part="mark mark-tl" class="mark mark--tl" aria-hidden="true"></span>
      <span part="mark mark-tr" class="mark mark--tr" aria-hidden="true"></span>
      <span part="mark mark-bl" class="mark mark--bl" aria-hidden="true"></span>
      <span part="mark mark-br" class="mark mark--br" aria-hidden="true"></span>
    `;
  }
}

defineElement('cm-cropmarks', CmCropmarks);

declare global {
  interface HTMLElementTagNameMap {
    'cm-cropmarks': CmCropmarks;
  }
}
