/**
 * <sf-editor-dropdown> — Filterable dropdown picker for card editors.
 *
 * Extends SfEditorInput. Accepts `items: unknown[]` via property binding only.
 * Dispatches 'input-update' on item selection (NOT on typing).
 * Typing only filters the visible list — it never dispatches.
 * A value can be cleared from the menu, which dispatches '', unless the field is `required`.
 *
 * Spec 10 § sf-editor-dropdown
 */
import {msg} from '@lit/localize';
import {
  type CSSResultGroup,
  type PropertyValues,
  type TemplateResult,
  css,
  html,
  nothing,
} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';

import {SfEditorInput} from './sf-editor-input.js';

/** Same as `max-height` of the menu. */
const MENU_MAX_PX = 240;
const MENU_GAP_PX = 4;

@customElement('sf-editor-dropdown')
export class SfEditorDropdown extends SfEditorInput {
  // Use `any[]` to handle both string[] and object[] (HassEntity[], etc.)
  // without TypeScript inheritance conflicts when subclasses override items type.
  @property({attribute: false}) items: unknown[] = [];
  @property({attribute: 'disabled-filter', type: Boolean}) disabledFilter =
    false;
  /** The configuration makes no sense without this value: the menu does not offer to clear it. */
  @property({type: Boolean}) required = false;

  @state() protected _open = false;
  @state() protected _filterQuery = '';
  protected _filteredItems: unknown[] = [];
  private _closing?: ReturnType<typeof setTimeout>;

  static override styles: CSSResultGroup = [
    SfEditorInput.styles,
    css`
      :host {
        position: relative;
        display: block;
        width: 100%;
      }

      .container {
        cursor: pointer;
      }

      .container::after {
        content: '❯';
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%) rotate(90deg);
        font-size: 0.75rem;
        color: var(--editor-text-secondary, rgba(224, 232, 255, 0.6));
        transition: transform 200ms;
        pointer-events: none;
      }

      .container.open::after {
        transform: translateY(-50%) rotate(270deg);
      }

      .dropdown-menu {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        right: 0;
        background: var(--editor-popup-bg, rgba(15, 20, 35, 0.98));
        border: 1px solid var(--editor-accent-line, rgba(0, 210, 255, 0.3));
        border-radius: 8px;
        z-index: 100;
        max-height: 240px;
        overflow-y: auto;
        box-shadow: 0 8px 24px var(--editor-shadow, rgba(0, 0, 0, 0.4));
        display: none;
      }

      .dropdown-menu.open {
        display: block;
      }

      /* In the top layer no accordion nor dialog cuts it; _placeMenu gives its place. */
      .dropdown-menu:popover-open {
        position: fixed;
        inset: auto;
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }

      .dropdown-item {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        cursor: pointer;
        font-size: 0.85rem;
        color: var(--editor-text, #e0e8ff);
        transition: background 150ms;
      }

      .dropdown-item:hover {
        background: var(--editor-accent-faint, rgba(0, 210, 255, 0.1));
      }

      .clear-item {
        color: var(--editor-text-secondary, rgba(224, 232, 255, 0.6));
        font-style: italic;
      }

      .dropdown-item .item-name {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      input {
        padding-right: 24px;
      }
    `,
  ];

  override disconnectedCallback(): void {
    clearTimeout(this._closing);
    this._open = false;
    this._followPage(false);
    super.disconnectedCallback();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('_open')) this._followPage(this._open);
    this._placeMenu();
  }

  private _followPage(follow: boolean): void {
    // Captured: the scroll of the dialog or panel that holds the editor does not bubble.
    const listen = follow
      ? window.addEventListener
      : window.removeEventListener;
    listen.call(window, 'scroll', this._placeMenu, true);
    listen.call(window, 'resize', this._placeMenu);
  }

  /** Under the field, or above it when the window leaves more room there. */
  private readonly _placeMenu = (): void => {
    const menu = this.shadowRoot?.querySelector<HTMLElement>('.dropdown-menu');
    const field = this.shadowRoot
      ?.querySelector('.container')
      ?.getBoundingClientRect();
    if (!menu?.showPopover || !field) return;
    if (!menu.matches(':popover-open')) menu.showPopover();
    const below = window.innerHeight - field.bottom - 2 * MENU_GAP_PX;
    const above = field.top - 2 * MENU_GAP_PX;
    const up =
      below < Math.min(menu.scrollHeight, MENU_MAX_PX) && above > below;
    menu.style.left = `${field.left}px`;
    menu.style.width = `${field.width}px`;
    menu.style.top = up ? 'auto' : `${field.bottom + MENU_GAP_PX}px`;
    menu.style.bottom = up
      ? `${window.innerHeight - field.top + MENU_GAP_PX}px`
      : 'auto';
    menu.style.maxHeight = `${Math.max(0, Math.min(MENU_MAX_PX, up ? above : below))}px`;
  };

  /** The field keeps the focus after a choice: a click is what opens the menu again. */
  protected _onClick(): void {
    if (!this._open && !this.disabled) this._onFocus();
  }

  protected _onFocus(): void {
    clearTimeout(this._closing);
    this._open = true;
    this._filterQuery = '';
    this._updateFilter();
  }

  protected _onBlur(): void {
    // Delay to allow click events inside the dropdown to fire first
    this._closing = setTimeout(() => {
      this._open = false;
    }, 150);
  }

  protected override _onInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    this._filterQuery = input.value;
    this._updateFilter();
    // CRITICAL: Typing must NOT dispatch input-update — only selection does.
  }

  protected _updateFilter(): void {
    if (this.disabledFilter) {
      this._filteredItems = [...this.items];
      return;
    }
    const q = this._filterQuery.toUpperCase();
    this._filteredItems = this.items.filter((item) =>
      this._itemMatchesQuery(item, q)
    );
  }

  protected _itemMatchesQuery(item: unknown, query: string): boolean {
    if (typeof item === 'string') {
      return item.toUpperCase().includes(query);
    }
    return true;
  }

  protected _selectItem(value: string): void {
    this.value = value;
    this._open = false;
    this._filterQuery = '';
    this._dispatch(value);
  }

  protected _renderItem(item: unknown, index: number): TemplateResult {
    const label = typeof item === 'string' ? item : String(item);
    return html`
      <div
        class="dropdown-item"
        data-index="${index}"
        @mousedown="${(e: Event) => {
          e.preventDefault();
          this._selectItem(label);
        }}"
      >
        <span class="item-name">${label}</span>
      </div>
    `;
  }

  protected _renderDropdown(): TemplateResult | typeof nothing {
    if (!this._open) return nothing;
    this._updateFilter();
    return html`
      <div class="dropdown-menu ${this._open ? 'open' : ''}" popover="manual">
        ${this.value && !this.required && !this._filterQuery ? this._renderClear() : nothing}
        ${this._filteredItems.map((item, i) => this._renderItem(item, i))}
      </div>
    `;
  }

  private _renderClear(): TemplateResult {
    return html`
      <div
        class="dropdown-item clear-item"
        @mousedown="${(e: Event) => {
          e.preventDefault();
          this._selectItem('');
        }}"
      >${msg('Clear')}</div>
    `;
  }

  /** The field and its menu; `shown` is the text of the input, `before` what comes ahead of it. */
  protected _renderField(
    shown: string,
    has: {readonly icon: boolean; readonly value: boolean},
    before: TemplateResult | typeof nothing = nothing
  ): TemplateResult {
    return html`
      <div class="container ${has.icon ? 'has-icon' : ''} ${has.value ? 'has-value' : ''} ${this._open ? 'open' : ''}">
        ${before}
        ${this.renderIcon()}
        <div class="input-group">
          <input
            type="text"
            .value="${shown}"
            placeholder=" "
            ?disabled="${this.disabled}"
            @focus="${this._onFocus}"
            @click="${this._onClick}"
            @blur="${this._onBlur}"
            @input="${this._onInput}"
          />
          <label>${this.label}</label>
        </div>
      </div>
      ${this._renderDropdown()}
    `;
  }

  override render(): TemplateResult {
    return this._renderField(this._open ? this._filterQuery : this.value, {
      icon: Boolean(this.icon),
      value: Boolean(this.value),
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-editor-dropdown': SfEditorDropdown;
  }
}
