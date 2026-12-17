import { LitElement, css, html, type PropertyValues } from 'lit';
import { clamp, defineElement, nextId } from '../internal/ui.js';

/**
 * `<cm-tooltip>` — a compact, hard-edged hint.
 *
 * Wrap a focusable element:
 *   <cm-tooltip text="Copy command"><button>Copy</button></cm-tooltip>
 *
 * The bubble is a light-DOM element (created by the component and projected
 * through a named slot), so the trigger's aria-describedby can legitimately
 * point at it across the same tree. It is promoted to the top layer with the
 * popover API when visible.
 */
export class CmTooltip extends LitElement {
  static properties = {
    text: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare text: string;
  declare disabled: boolean;

  private visible = false;
  private bubbleEl: HTMLElement | null = null;
  private described: HTMLElement | null = null;
  private previousDescribedBy: string | null = null;
  private showTimer: ReturnType<typeof setTimeout> | undefined;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.text = '';
    this.disabled = false;
  }

  static styles = css`
    :host {
      display: inline-block;
      max-width: 100%;
      vertical-align: middle;
    }

    .tooltip-slot {
      display: contents;
    }

    /* The bubble is created in light DOM so aria-describedby resolves.
       It is styled from here via ::slotted and promoted to the top layer. */
    ::slotted([slot='tooltip']) {
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      z-index: 1000;
      inline-size: max-content;
      max-inline-size: min(260px, calc(100vw - 16px));
      margin: 0;
      padding: 8px 10px;
      border: 0;
      border-radius: 0;
      background: var(--cm-tone-strong);
      color: var(--cm-tone-strong-fg);
      font-family: var(--cm-font-mono);
      font-size: 0.6875rem;
      font-weight: 500;
      line-height: 1.45;
      letter-spacing: 0.01em;
      text-wrap: balance;
      overflow-wrap: anywhere;
    }

    ::slotted([slot='tooltip'][hidden]) {
      display: none !important;
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerenter', this.onPointerEnter);
    this.addEventListener('pointerleave', this.onPointerLeave);
    this.addEventListener('focusin', this.onFocusIn);
    this.addEventListener('focusout', this.onFocusOut);
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this.onDocumentKeydown, true);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onViewportChange);
      window.addEventListener('scroll', this.onViewportChange, true);
    }
    if (this.hasUpdated) this.ensureBubble();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pointerenter', this.onPointerEnter);
    this.removeEventListener('pointerleave', this.onPointerLeave);
    this.removeEventListener('focusin', this.onFocusIn);
    this.removeEventListener('focusout', this.onFocusOut);
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.onDocumentKeydown, true);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onViewportChange);
      window.removeEventListener('scroll', this.onViewportChange, true);
    }
    this.clearTimers();
    this.unlinkTrigger();
    this.hideNow();
  }

  protected override firstUpdated(): void {
    this.ensureBubble();
    this.linkTrigger();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('text')) {
      if (this.bubbleEl) this.bubbleEl.textContent = this.text;
      if (!this.text.trim()) this.hideNow();
    }
  }

  private ensureBubble(): void {
    if (!this.bubbleEl) {
      const existing = this.querySelector<HTMLElement>(':scope > [slot="tooltip"]');
      if (existing) {
        this.bubbleEl = existing;
      } else {
        const bubble = document.createElement('div');
        bubble.setAttribute('slot', 'tooltip');
        bubble.setAttribute('role', 'tooltip');
        bubble.setAttribute('popover', 'manual');
        bubble.hidden = true;
        this.append(bubble);
        this.bubbleEl = bubble;
      }
      this.bubbleEl.id = nextId('cm-tooltip');
      this.bubbleEl.addEventListener('pointerenter', this.onBubbleEnter);
      this.bubbleEl.addEventListener('pointerleave', this.onBubbleLeave);
    }
    this.bubbleEl.textContent = this.text;
  }

  private get trigger(): HTMLElement | null {
    return (this.firstElementChild as HTMLElement | null) ?? null;
  }

  private linkTrigger(): void {
    const trigger = this.trigger;
    if (!trigger || !this.bubbleEl) return;
    if (this.described && this.described !== trigger) this.unlinkTrigger();
    this.described = trigger;
    this.previousDescribedBy = trigger.getAttribute('aria-describedby');
    const tokens = new Set((this.previousDescribedBy ?? '').split(/\s+/).filter(Boolean));
    tokens.add(this.bubbleEl.id);
    trigger.setAttribute('aria-describedby', [...tokens].join(' '));
  }

  private unlinkTrigger(): void {
    if (!this.described) return;
    if (this.previousDescribedBy) this.described.setAttribute('aria-describedby', this.previousDescribedBy);
    else this.described.removeAttribute('aria-describedby');
    this.described = null;
    this.previousDescribedBy = null;
  }

  private onSlotChange = (): void => {
    this.ensureBubble();
    this.linkTrigger();
  };

  private clearTimers(): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.showTimer = undefined;
    this.hideTimer = undefined;
  }

  private cancelPending(): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.showTimer = undefined;
    this.hideTimer = undefined;
  }

  private scheduleShow(delay: number): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    this.showTimer = setTimeout(() => {
      this.showTimer = undefined;
      this.show();
    }, delay);
  }

  private scheduleHide(delay: number): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      this.hideTimer = undefined;
      this.hideNow();
    }, delay);
  }

  private isPopoverOpen(bubble: HTMLElement): boolean {
    return typeof bubble.showPopover === 'function' && bubble.matches(':popover-open');
  }

  show(): void {
    if (this.disabled || !this.text.trim()) return;
    this.cancelPending();
    this.ensureBubble();
    const bubble = this.bubbleEl;
    if (!bubble || this.visible) return;
    this.visible = true;
    bubble.hidden = false;
    if (typeof bubble.showPopover === 'function' && !this.isPopoverOpen(bubble)) {
      try {
        bubble.showPopover();
      } catch {
        /* Fall back to a fixed-position bubble. */
      }
    }
    this.position();
  }

  hideNow(): void {
    this.clearTimers();
    const bubble = this.bubbleEl;
    if (bubble) {
      if (this.isPopoverOpen(bubble)) {
        try {
          bubble.hidePopover();
        } catch {
          /* noop */
        }
      }
      bubble.hidden = true;
    }
    this.visible = false;
  }

  private position(): void {
    const bubble = this.bubbleEl;
    const trigger = this.trigger ?? this;
    if (!bubble || bubble.hidden) return;

    const rect = trigger.getBoundingClientRect();
    const bubbleRect = bubble.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    let top = rect.top - bubbleRect.height - gap;
    if (top < margin) top = rect.bottom + gap;

    let left = rect.left + rect.width / 2 - bubbleRect.width / 2;
    left = clamp(left, margin, Math.max(margin, window.innerWidth - bubbleRect.width - margin));

    bubble.style.left = `${Math.round(left)}px`;
    bubble.style.top = `${Math.round(top)}px`;
  }

  private onPointerEnter = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || this.disabled) return;
    this.cancelPending();
    this.scheduleShow(350);
  };

  private onPointerLeave = (): void => {
    if (this.showTimer) clearTimeout(this.showTimer);
    this.showTimer = undefined;
    if (this.visible) this.scheduleHide(110);
  };

  private onFocusIn = (): void => {
    if (this.disabled) return;
    this.cancelPending();
    this.show();
  };

  private onFocusOut = (): void => {
    if (this.showTimer) clearTimeout(this.showTimer);
    this.showTimer = undefined;
    if (this.visible) this.scheduleHide(0);
  };

  private onBubbleEnter = (): void => {
    this.cancelPending();
  };

  private onBubbleLeave = (): void => {
    if (this.visible) this.scheduleHide(90);
  };

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.visible) this.hideNow();
  };

  private onViewportChange = (): void => {
    if (this.visible) this.position();
  };

  override render() {
    return html`
      <slot @slotchange=${this.onSlotChange}></slot>
      <slot name="tooltip" class="tooltip-slot"></slot>
    `;
  }
}

defineElement('cm-tooltip', CmTooltip);

declare global {
  interface HTMLElementTagNameMap {
    'cm-tooltip': CmTooltip;
  }
}
