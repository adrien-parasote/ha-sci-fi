/**
 * <sf-editor-input> — Base text/number input field for card editors.
 *
 * Dispatches 'input-update' with { id, kind, value } on user input.
 * All other editor inputs extend this component.
 *
 * Spec 10 § Editor Input Components
 */
import {
  type CSSResultGroup,
  LitElement,
  type TemplateResult,
  css,
  html,
  nothing,
} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {live} from 'lit/directives/live.js';

import '../sf-icon/sf-icon.js';

import {reducedMotionStyles} from '../../styles/reduced-motion.js';
import {readNumber} from '../../utils/entity-state.js';

/** Payload dispatched by all editor input components: a text, or what an input of its own kind edits. */
export interface InputUpdateDetail<Value = string> {
  id: string;
  kind: string;
  value: Value;
  type?: 'add' | 'remove';
}

@customElement('sf-editor-input')
export class SfEditorInput extends LitElement {
  @property({type: String}) label = '';
  @property({type: String}) icon = '';
  @property({type: String}) value = '';
  @property({attribute: 'element-id', type: String}) elementId = '';
  @property({type: String}) kind = '';
  @property({type: Boolean}) disabled = false;
  @property({type: String}) type = 'text';
  @property({type: String}) placeholder = '';

  static override styles: CSSResultGroup = [
    css`
    :host {
      display: block;
      width: 100%;
    }

    .container {
      position: relative;
      display: flex;
      flex-direction: row;
      align-items: center;
      background: var(--editor-surface-input, rgba(255, 255, 255, 0.04));
      border: 1px solid var(--editor-accent-border, rgba(0, 210, 255, 0.2));
      border-radius: 8px;
      padding: 0 12px;
      min-height: 56px;
      transition: border-color 200ms;
      box-sizing: border-box;
      width: 100%;
    }

    .container:focus-within {
      border-color: var(--editor-accent, #00d2ff);
    }

    .container.has-icon {
      padding-left: 40px;
    }

    .icon-slot {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      display: flex;
      align-items: center;
      color: var(--editor-text-secondary, rgba(224, 232, 255, 0.6));
      pointer-events: none;
    }

    .input-group {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 18px 0 6px 0;
    }

    label {
      position: absolute;
      top: 50%;
      left: 0;
      transform: translateY(-50%);
      font-size: 0.875rem;
      color: var(--editor-text-secondary, rgba(224, 232, 255, 0.6));
      pointer-events: none;
      transition: all 200ms cubic-bezier(0, 0, 0.2, 1);
      transform-origin: left top;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 90%;
    }

    input:focus ~ label,
    input:not(:placeholder-shown) ~ label,
    .has-value label {
      top: 8px;
      transform: translateY(0) scale(0.75);
      color: var(--editor-accent, #00d2ff);
    }

    input {
      background: none;
      border: none;
      outline: none;
      color: var(--editor-text, #e0e8ff);
      font-size: 0.875rem;
      width: 100%;
      padding: 0;
      margin-top: 5px;
      caret-color: var(--editor-accent, #00d2ff);
    }

    input:disabled {
      color: var(--editor-text-disabled, rgba(224, 232, 255, 0.3));
    }

    input[type='color'] {
      width: 36px;
      height: 28px;
      padding: 0;
      cursor: pointer;
      border-radius: 4px;
    }
  `,
    reducedMotionStyles,
  ];

  protected _onInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    // « 0. », on the way to « 0.25 », reads as an empty value: sent, it would wipe what is being typed.
    if (input.validity.badInput) return;
    this.value = input.value;
    this._dispatch(input.value);
  }

  /**
   * What the box shows. A number being typed keeps its text as long as it reads as the value held:
   * writing « 0 » over « 0. », « -0 » or « 0.0 » would lose the point, the minus or the zero.
   */
  private _shownText(): string {
    const input = this.shadowRoot?.querySelector<HTMLInputElement>(
      'input[type="number"]'
    );
    if (!input) return this.value;
    const isKept =
      input.validity.badInput ||
      readNumber(input.value) === readNumber(this.value);
    return isKept ? input.value : this.value;
  }

  protected _dispatch(value: string, type?: 'add' | 'remove'): void {
    const detail: InputUpdateDetail = {
      id: this.elementId,
      kind: this.kind,
      value,
      ...(type !== undefined ? {type} : {}),
    };
    this.dispatchEvent(
      new CustomEvent<InputUpdateDetail>('input-update', {
        bubbles: true,
        composed: true,
        detail,
      })
    );
  }

  /** The button that takes the chip at `index` away, for the inputs that hold several values. */
  protected renderChipDelete(index: number): TemplateResult {
    return html`<button
      class="chip-delete"
      @click="${(e: Event) => {
        e.stopPropagation();
        this._dispatch(String(index), 'remove');
      }}"
    >✕</button>`;
  }

  protected renderIcon(): TemplateResult | typeof nothing {
    if (!this.icon) return nothing;
    return html`
      <div class="icon-slot">
        <sf-icon icon="${this.icon}" style="--icon-width:18px;--icon-height:18px;"></sf-icon>
      </div>
    `;
  }

  override render(): TemplateResult {
    // The label leaves the line of the text as soon as there is one, typed or in grey.
    const hasText = !!this.value || !!this.placeholder;
    return html`
      <div class="container ${this.icon ? 'has-icon' : ''} ${hasText ? 'has-value' : ''}">
        ${this.renderIcon()}
        <div class="input-group">
          <input
            .type="${this.type}"
            .value="${live(this._shownText())}"
            placeholder="${this.placeholder || ' '}"
            ?disabled="${this.disabled}"
            @input="${this._onInput}"
          />
          <label>${this.label}</label>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-editor-input': SfEditorInput;
  }
}
