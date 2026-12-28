import {msg, updateWhenLocaleChanges} from '@lit/localize';
import {
  type CSSResultGroup,
  LitElement,
  type TemplateResult,
  css,
  html,
} from 'lit';
import {customElement, property} from 'lit/decorators.js';

import {editorPanelStyles} from '../../styles/editor-inputs-shared.js';
import type {ActionConfig} from '../../types/config.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import {InputUpdateDetail} from './sf-editor-input.js';

import '../sf-icon/sf-icon.js';
import './sf-editor-input.js';
import './sf-editor-action.js';

import {reducedMotionStyles} from '../../styles/reduced-motion.js';

/** A source that runs an action, under the name it shows. */
type ActionSource = ActionConfig & {readonly name?: string};
/** A source as the configuration writes it. */
type SourceEntry = string | ActionSource;

/** The name of a source written as text (a number counts as one), or undefined for an action object. */
function textSource(source: unknown): string | undefined {
  return typeof source === 'object' && source !== null
    ? undefined
    : String(source ?? '');
}

@customElement('sf-editor-source-list')
export class SfEditorSourceList extends LitElement {
  @property({attribute: false}) hass?: HomeAssistantExt;
  @property({type: String}) label = '';
  @property({type: Array}) values: SourceEntry[] = [];
  @property({attribute: 'element-id', type: String}) elementId = '';

  static override styles: CSSResultGroup = [
    editorPanelStyles,
    css`
    .label {
      margin-bottom: 12px;
    }

    .source-item {
      background: var(--editor-field-bg, rgba(0, 0, 0, 0.3));
      border: 1px solid var(--editor-field-border, rgba(255, 255, 255, 0.1));
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 12px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .source-header {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 12px;
    }

    .delete-btn {
      background: none;
      border: none;
      color: var(--editor-error, #ff4444);
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      transition: background 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 24px;
    }

    .delete-btn:hover {
      background: var(--editor-error-faint, rgba(255, 68, 68, 0.1));
    }

    .add-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 10px;
      background: var(--editor-accent-faint, rgba(0, 210, 255, 0.1));
      border: 1px dashed var(--editor-accent-strong-border, rgba(0, 210, 255, 0.4));
      color: var(--editor-accent, #00d2ff);
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.875rem;
      transition: all 0.2s;
    }

    .add-btn:hover {
      background: var(--editor-accent-border, rgba(0, 210, 255, 0.2));
      border-color: var(--editor-accent-strong, rgba(0, 210, 255, 0.8));
    }
  `,
    reducedMotionStyles,
  ];

  constructor() {
    super();
    updateWhenLocaleChanges(this);
  }

  private _dispatch(): void {
    const detail: InputUpdateDetail<SourceEntry[]> = {
      id: this.elementId,
      kind: 'source-list',
      value: this.values,
    };
    this.dispatchEvent(
      new CustomEvent<InputUpdateDetail<SourceEntry[]>>('input-update', {
        bubbles: true,
        composed: true,
        detail,
      })
    );
  }

  private _addSource(): void {
    this.values = [
      ...(this.values || []),
      {name: msg('New source'), action: 'call-service'},
    ];
    this._dispatch();
  }

  private _removeSource(index: number): void {
    const newValues = [...(this.values || [])];
    newValues.splice(index, 1);
    this.values = newValues;
    this._dispatch();
  }

  private _updateSourceName(index: number, newName: string): void {
    const source = this.values[index];
    const newValues = [...this.values];
    // The TV selects a source written as text by that very text.
    newValues[index] =
      textSource(source) === undefined
        ? {...(source as ActionSource), name: newName}
        : newName;
    this.values = newValues;
    this._dispatch();
  }

  private _updateSourceAction(index: number, newAction: ActionConfig): void {
    const source = this.values[index];
    const newValues = [...this.values];
    newValues[index] = {
      ...newAction,
      name: textSource(source) ?? (source as ActionSource).name,
    };
    this.values = newValues;
    this._dispatch();
  }

  override render(): TemplateResult {
    return html`
      <div class="container">
        <div class="label">${this.label}</div>
        
        ${(this.values || []).map((src, index) => {
          const text = textSource(src);
          const name = text ?? ((src as ActionSource).name || '');
          const actionConfig =
            text === undefined ? {...(src as ActionSource)} : null;
          // Remove name from action config for the ha-selector
          if (actionConfig) delete actionConfig.name;

          return html`
            <div class="source-item">
              <div class="source-header">
                <sf-editor-input
                  label=${msg('Source name')}
                  .value=${name}
                  @input-update=${(e: CustomEvent<InputUpdateDetail>) => {
                    e.stopPropagation();
                    this._updateSourceName(index, e.detail.value);
                  }}
                  style="flex: 1;"
                ></sf-editor-input>
                <button class="delete-btn" @click=${() => this._removeSource(index)} title=${msg('Remove source')}>
                  <sf-icon icon="mdi:delete" style="--icon-width:18px;--icon-height:18px;"></sf-icon>
                </button>
              </div>
              
              <sf-editor-action
                label=${msg('Action')}
                .hass=${this.hass}
                .value=${actionConfig}
                @input-update=${(
                  e: CustomEvent<InputUpdateDetail<ActionConfig>>
                ) => {
                  e.stopPropagation();
                  this._updateSourceAction(index, e.detail.value);
                }}
              ></sf-editor-action>
            </div>
          `;
        })}
        
        <button class="add-btn" @click=${this._addSource}>
          <sf-icon icon="mdi:plus" style="--icon-width:18px;--icon-height:18px;"></sf-icon>
          ${msg('Add source')}
        </button>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-editor-source-list': SfEditorSourceList;
  }
}
