import { html, svg, type SVGTemplateResult, type TemplateResult } from 'lit';
import { ICON_PATHS, type IconName } from '../icons.js';

export type Tone = 'ink' | 'paper' | 'grass' | 'cobalt' | 'sky' | 'sun' | 'clay' | 'plum' | 'custom';
export const TONES: readonly Tone[] = ['ink', 'paper', 'grass', 'cobalt', 'sky', 'sun', 'clay', 'plum', 'custom'];

export type Size = 'sm' | 'md' | 'lg';

export function defineElement(tag: string, ctor: CustomElementConstructor): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
    customElements.define(tag, ctor);
  }
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

let idCounter = 0;
export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

export function icon(name: IconName, strokeWidth = 2): SVGTemplateResult {
  return svg`
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      stroke-width="${strokeWidth}"
      stroke-linecap="square"
      stroke-linejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      ${ICON_PATHS[name].map((d) => svg`<path d=${d}></path>`)}
    </svg>
  `;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

export function emit<T>(
  target: EventTarget,
  name: string,
  detail?: T,
  options: { bubbles?: boolean; composed?: boolean; cancelable?: boolean } = {},
): CustomEvent<T> {
  const event = new CustomEvent<T>(name, {
    detail: detail as T,
    bubbles: options.bubbles ?? true,
    composed: options.composed ?? true,
    cancelable: options.cancelable ?? false,
  });
  target.dispatchEvent(event);
  return event;
}

export const visuallyHidden = `
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

export function iconButtonTemplate(
  name: IconName,
  label: string,
  attrs: { disabled?: boolean; part?: string } = {},
): TemplateResult {
  return html`<button
    type="button"
    part=${attrs.part ?? 'close'}
    class="icon-btn"
    aria-label=${label}
    ?disabled=${attrs.disabled}
  >
    ${icon(name, 2.25)}
  </button>`;
}
