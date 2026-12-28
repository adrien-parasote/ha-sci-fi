import {msg, str} from '@lit/localize';
import {
  type CSSResultGroup,
  LitElement,
  type TemplateResult,
  css,
  html,
  nothing,
} from 'lit';
import {customElement, property} from 'lit/decorators.js';

import {bareButtonStyles} from '../../styles/bare-button.js';
import {sciFiCommonStyles} from '../../styles/common.js';

/** « label: text », or the one that is not empty. */
export function joinLabel(label: string, text: string): string {
  return label && text ? msg(str`${label}: ${text}`) : label || text;
}

/** A browser clicks a native button at each repeat of a held Enter: only the first press counts. */
export function preventHeldEnter(e: KeyboardEvent): void {
  if (e.repeat && e.key === 'Enter') e.preventDefault();
}

@customElement('sf-button')
export class SciFiButton extends LitElement {
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles: CSSResultGroup = [
    sciFiCommonStyles,
    bareButtonStyles,
    css`
      :host {
        display: block; /* needed for margin:auto centering to work in flex parents */
        --btn-icon-color: var(--sf-primary-icon-color, var(--sf-primary));
        --btn-icon-size: var(--btn-size, var(--sf-icon-size-md, 24px));
        --btn-icon-disabled-color: var(--sf-disabled-icon-color, var(--sf-primary-dim));
      }
      /* Three widths, since a native button shrinks to its content, and 100% would overflow
         by the padding and the border. */
      .btn {
        display: block;
        width: -webkit-fill-available;
        width: -moz-available;
        width: stretch;
        background-color: transparent;
        border: none;
        margin: auto;
      }
      .btn-border {
        background: linear-gradient(
          to bottom,
          rgba(0, 0, 0, 0.7) 0%,
          rgba(0, 0, 0, 0.2) 100%
        );
        border-radius: var(--sf-border-radius, 8px);
        border: var(--sf-border-width, 1px) solid var(--sf-primary);
        width: var(--sf-icon-size-sm, 16px);
        height: var(--sf-icon-size-sm, 16px);
        fill: var(--sf-primary);
        padding: 5px;
      }
      .btn-rounded {
        border: 50%;
      }
      .btn sf-icon {
        --icon-color: var(--btn-icon-color);
        --icon-width: var(--btn-icon-size);
        --icon-height: var(--btn-icon-size);
        cursor: pointer;
      }
      .btn-border sf-icon {
        --icon-width: var(--sf-icon-size-sm, 16px);
        --icon-height: var(--sf-icon-size-sm, 16px);
      }
      .btn.disabled sf-icon {
        --icon-color: var(--btn-icon-disabled-color);
        cursor: unset;
      }
      .btn-border:hover {
        background-color: var(--sf-bg-tertiary, rgba(0, 210, 255, 0.1));
      }
    `,
  ];

  @property({type: Boolean, attribute: 'has-border'})
  hasBorder = false;

  @property({type: String})
  icon = '';

  /** Name of the button for a screen reader, and its tooltip. Not drawn. */
  @property({type: String})
  label = '';

  /** Marks the button of the element shown, among a set. */
  @property({type: Boolean})
  current = false;

  @property({type: Boolean})
  disabled = false;

  @property({type: Boolean})
  rounded = false;

  protected override render(): TemplateResult {
    return this.displayBtn();
  }

  displayBtn(): TemplateResult {
    return this.renderBtn(
      `${this.hasBorder ? 'btn-border' : ''} ${this.rounded ? 'btn-rounded' : ''} ${this.disabled ? 'disabled' : ''}`
    );
  }

  /** The native button of every shared button: its icon, then what the component adds. */
  protected renderBtn(
    classes: string,
    content: TemplateResult | typeof nothing = nothing
  ): TemplateResult {
    const expanded = this.menuExpanded();
    return html`
      <button
        type="button"
        class="btn bare ${classes}"
        aria-label=${this.accessibleName() || nothing}
        title=${this.label || nothing}
        aria-current=${this.current ? 'true' : nothing}
        aria-haspopup=${expanded === null ? nothing : 'menu'}
        aria-expanded=${expanded === null ? nothing : String(expanded)}
        ?disabled=${this.disabled}
        @click=${this.clickBtn}
        @keydown=${this.onBtnKeydown}
      >
        <sf-icon aria-hidden="true" .icon=${this.icon}></sf-icon>
        ${content}
      </button>
    `;
  }

  /** Empty when the content names the button. */
  protected accessibleName(): string {
    return this.label;
  }

  /** Whether the menu the button opens is shown, null when it opens none. */
  protected menuExpanded(): boolean | null {
    return null;
  }

  protected onBtnKeydown(e: KeyboardEvent): void {
    preventHeldEnter(e);
  }

  clickBtn(e: Event): void {
    if (this.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    this.dispatchEvent(
      new CustomEvent('button-click', {
        bubbles: true,
        composed: true,
        detail: {
          element: this,
        },
      })
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-button': SciFiButton;
  }
}
