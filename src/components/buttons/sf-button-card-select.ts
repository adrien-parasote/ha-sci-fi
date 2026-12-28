import {
  type CSSResultGroup,
  type PropertyValues,
  type TemplateResult,
  css,
  html,
} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';

import {SciFiCardButton} from './sf-button-card.js';

export interface ButtonSelectItem {
  id: string;
  text: string;
  icon: string;
  color?: string;
}

/** Keys that act once however long they are held. */
const ONCE_KEYS = ['Enter', ' ', 'Escape'];

/** The rank each key moves to, from the rank `at` of a list of `count` items. */
const MOVES: Record<string, (at: number, count: number) => number> = {
  ArrowDown: (at, count) => (at + 1) % count,
  ArrowUp: (at, count) => (at - 1 + count) % count,
  Home: () => 0,
  End: (_at, count) => count - 1,
};

/** Keeps the key from the browser and from what surrounds the button. */
function consume(e: Event): void {
  e.preventDefault();
  e.stopPropagation();
}

const isHeldOnce = (e: KeyboardEvent): boolean =>
  e.repeat && ONCE_KEYS.includes(e.key);

/** A click made with a pointer counts its presses; one made with a key or from code does not. */
const isPointerClick = (e?: Event): boolean =>
  e instanceof MouseEvent && e.detail > 0;

const sameChoices = (
  before: ButtonSelectItem[],
  after: ButtonSelectItem[]
): boolean =>
  before.length === after.length &&
  before.every((item, i) => item.id === after[i]!.id);

@customElement('sf-button-card-select')
export class SciFiCardSelectButton extends SciFiCardButton {
  static override get styles() {
    return [
      super.styles,
      css`
      :host {
        position: relative;
        display: block;
        height: fit-content;
        --border: 1px solid var(--sf-primary, #00d2ff);
        --sf-border-radius: 6px;
      }
      .items.hide {
        display: none;
      }
      .items {
        position: absolute;
        transform: translateY(-100%);
        display: flex;
        background-color: var(--sf-bg-primary, #0d1117);
        flex-direction: column;
        min-height: fit-content;
        border: var(--sf-border-width, 1px) solid var(--sf-border);
        border-bottom: none;
        border-top-left-radius: var(--sf-border-radius, 8px);
        border-top-right-radius: var(--sf-border-radius, 8px);
        color: var(--sf-text-secondary);
        font-size: var(--sf-text-sm, 12px);
        cursor: pointer;
        z-index: 100;
        white-space: nowrap;
      }
      .items.left {
        right: 100%;
        left: auto;
        top: auto;
        bottom: 0;
        border-radius: var(--sf-border-radius, 8px);
        border: var(--sf-border-width, 1px) solid var(--sf-border);
        transform: none;
      }
      .items.left.down {
        top: 0;
        bottom: auto;
      }
      .items.bottom {
        top: 100%;
        bottom: auto;
        right: 0;
        left: auto;
        transform: none;
        border-top: none;
        border-bottom: var(--sf-border-width, 1px) solid var(--sf-border);
        border-top-left-radius: 0;
        border-top-right-radius: 0;
        border-bottom-left-radius: var(--sf-border-radius, 8px);
        border-bottom-right-radius: var(--sf-border-radius, 8px);
      }
      .items.above {
        bottom: 100%;
        right: 0;
        transform: none;
      }
      .items .item {
        display: flex;
        flex-direction: row;
        column-gap: 5px;
        padding: 5px;
        border-bottom: var(--sf-border-width, 1px) solid var(--sf-border);
        min-width: 90px;
        text-transform: capitalize;
        align-items: center;
      }
      .items .item:focus-visible {
        outline: 2px solid var(--sf-primary);
        outline-offset: -2px;
      }
      .items .item:hover {
        background-color: var(--sf-bg-tertiary, rgba(0, 210, 255, 0.1));
      }
      .items .item:last-of-type {
        border-bottom: none;
      }
      .items .item sf-icon {
        --icon-width: var(--sf-icon-size-sm, 16px);
        --icon-height: var(--sf-icon-size-sm, 16px);
      }
    `,
    ] as CSSResultGroup;
  }

  @property({type: Array})
  items: ButtonSelectItem[] = [];

  @property({type: String})
  position = 'top';

  @state()
  private _open = false;

  private __openedByPointer = false;

  protected override willUpdate(changed: PropertyValues): void {
    if (!this._open) return;
    if (this.disabled) {
      this._open = false;
      return;
    }
    // A list opened in this very update has shown no other choices yet.
    const shown = changed.has('_open')
      ? undefined
      : (changed.get('items') as ButtonSelectItem[] | undefined);
    if (!shown || sameChoices(shown, this.items)) return;
    this._open = false;
    // Before the new items are drawn: the one that has the focus may be gone afterwards.
    if (this.shadowRoot?.activeElement?.matches('.item')) this.__focusBtn();
  }

  protected override updated(changed: PropertyValues): void {
    if (this._open && changed.has('_open')) {
      this.__itemButtons()[0]?.focus({preventScroll: this.__openedByPointer});
    }
  }

  protected override render(): TemplateResult {
    return html` ${this.displayBtn()} ${this.__displayItems()} `;
  }

  protected override menuExpanded(): boolean {
    return this._open;
  }

  private __displayItems(): TemplateResult {
    return html`
      <div
        class="items ${this._open ? '' : 'hide'} ${this.position}"
        role="menu"
        aria-label=${this.label || this.title || this.text}
        @keydown=${this.__onListKeydown}
      >
        ${this.items.map((item, idx) => {
          const color = item.color || 'var(--sf-text-secondary)';
          return html`<button
            type="button"
            role="menuitem"
            tabindex="-1"
            class="item bare"
            style="color:${color}"
            @click="${(e: Event) => this.__select(e, idx)}"
          >
            <sf-icon
              aria-hidden="true"
              .icon=${item.icon}
              style="--icon-color:${color}"
            ></sf-icon>
            <span>${item.text}</span>
          </button>`;
        })}
      </div>
    `;
  }

  private __itemButtons(): HTMLButtonElement[] {
    return [
      ...(this.shadowRoot?.querySelectorAll<HTMLButtonElement>('.item') ?? []),
    ];
  }

  private __focusBtn(options?: FocusOptions): void {
    this.shadowRoot?.querySelector<HTMLButtonElement>('.btn')?.focus(options);
  }

  private __close(e?: Event): void {
    this._open = false;
    this.__focusBtn({preventScroll: isPointerClick(e)});
  }

  private __select(e: Event, idx: number): void {
    consume(e);
    this.__close(e);
    this.dispatchEvent(
      new CustomEvent('button-select', {
        bubbles: true,
        composed: true,
        detail: this.items[idx],
      })
    );
  }

  /** What a key does the same from the button and from an item. Tells whether it did it. */
  private __handleCommonKey(e: KeyboardEvent): boolean {
    if (isHeldOnce(e)) {
      consume(e);
      return true;
    }
    if (!this._open || (e.key !== 'Escape' && e.key !== 'Tab')) return false;
    // Tab is left to the browser, which moves on from the button.
    if (e.key === 'Escape') consume(e);
    this.__close(e);
    return true;
  }

  protected override onBtnKeydown(e: KeyboardEvent): void {
    if (this.__handleCommonKey(e)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      this.clickBtn(e);
    } else if (this._open && e.key === 'ArrowDown') {
      consume(e);
      this.__itemButtons()[0]?.focus();
    }
  }

  private __onListKeydown(e: KeyboardEvent): void {
    if (this.__handleCommonKey(e)) return;
    const items = this.__itemButtons();
    const at = items.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    if (e.key === 'Enter' || e.key === ' ') {
      this.__select(e, at);
      return;
    }
    const rank = MOVES[e.key]?.(at, items.length);
    if (rank === undefined) return;
    consume(e);
    items[rank]?.focus();
  }

  /** Opens the list, or closes it. */
  override clickBtn(e?: Event): void {
    if (this.disabled) return;
    if (e) consume(e);
    if (this._open) {
      this.__close(e);
      return;
    }
    this.__openedByPointer = isPointerClick(e);
    this._open = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-button-card-select': SciFiCardSelectButton;
  }
}
