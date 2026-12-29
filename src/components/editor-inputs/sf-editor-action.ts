import {msg, updateWhenLocaleChanges} from '@lit/localize';
import {
  type CSSResultGroup,
  LitElement,
  type TemplateResult,
  css,
  html,
  nothing,
} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';

import {editorPanelStyles} from '../../styles/editor-inputs-shared.js';
import type {ActionConfig} from '../../types/config.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import {InputUpdateDetail} from './sf-editor-input.js';

@customElement('sf-editor-action')
export class SfEditorAction extends LitElement {
  @property({attribute: false}) hass?: HomeAssistantExt;
  @property({type: String}) label = '';
  @property({type: Object}) value?: ActionConfig;
  @property({attribute: 'element-id', type: String}) elementId = '';

  @state() private _fallbackError = '';

  static override styles: CSSResultGroup = [
    editorPanelStyles,
    css`
    .label {
      margin-bottom: 8px;
    }

    /* Fallback UI for workbench */
    textarea {
      width: 100%;
      height: 100px;
      background: var(--editor-field-bg, rgba(0, 0, 0, 0.3));
      border: 1px solid var(--editor-field-border, rgba(255, 255, 255, 0.1));
      color: var(--editor-text, #e0e8ff);
      font-family: monospace;
      padding: 8px;
      box-sizing: border-box;
      border-radius: 4px;
    }
    
    .error {
      color: var(--editor-error, #ff4444);
      font-size: 0.75rem;
      margin-top: 4px;
    }

    .fallback-ui {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
  `,
  ];

  constructor() {
    super();
    updateWhenLocaleChanges(this);
  }

  private _onSelectorChanged(
    e: CustomEvent<{value: ActionConfig | undefined}>
  ): void {
    e.stopPropagation();
    this._dispatch(e.detail.value);
  }

  /** The text of one field is not the action: only the action leaves this component. */
  private _onFallbackInput(
    field: string
  ): (e: CustomEvent<InputUpdateDetail>) => void {
    return (e) => {
      e.stopPropagation();
      this._updateFallbackField(field, e.detail.value);
    };
  }

  private _updateFallbackField(field: string, val: string): void {
    const newVal: {-readonly [K in keyof ActionConfig]?: ActionConfig[K]} = {
      ...(this.value || {}),
    };

    if (field === 'action') {
      newVal.action = val || 'none';
    } else if (field === 'service') {
      newVal.service = val;
    } else if (field === 'navigation_path') {
      newVal.navigation_path = val;
    } else if (field === 'data.entity_id') {
      if (!newVal.data) newVal.data = {};
      newVal.data.entity_id = val;
    }

    this._dispatch(newVal as ActionConfig);
  }

  private _dispatch(value: ActionConfig | undefined): void {
    const detail: InputUpdateDetail<ActionConfig | undefined> = {
      id: this.elementId,
      kind: 'action',
      value,
    };
    this.dispatchEvent(
      new CustomEvent<InputUpdateDetail<ActionConfig | undefined>>(
        'input-update',
        {
          bubbles: true,
          composed: true,
          detail,
        }
      )
    );
  }

  override render(): TemplateResult {
    const hasHaSelector = customElements.get('ha-selector');

    return html`
      <div class="container">
        <div class="label">${this.label}</div>
        
        ${
          hasHaSelector
            ? html`
              <ha-selector
                .hass=${this.hass}
                .selector=${{action: {}}}
                .value=${this.value}
                @value-changed=${this._onSelectorChanged}
              ></ha-selector>
            `
            : html`
              <div class="fallback-ui">
                <sf-editor-input
                  label=${msg('Action type (e.g. call-service, navigate, none)')}
                  .value=${this.value?.action || ''}
                  @input-update=${this._onFallbackInput('action')}
                ></sf-editor-input>
                
                ${
                  this.value?.action === 'call-service'
                    ? html`
                  <sf-editor-input
                    label=${msg('Service (e.g. media_player.play_media)')}
                    .value=${this.value?.service || ''}
                    @input-update=${this._onFallbackInput('service')}
                  ></sf-editor-input>
                  <sf-editor-input
                    label=${msg('Entity ID (data.entity_id)')}
                    .value=${this.value?.data?.entity_id || ''}
                    @input-update=${this._onFallbackInput('data.entity_id')}
                  ></sf-editor-input>
                `
                    : nothing
                }
                
                ${
                  this.value?.action === 'navigate'
                    ? html`
                  <sf-editor-input
                    label=${msg('Navigation path')}
                    .value=${this.value?.navigation_path || ''}
                    @input-update=${this._onFallbackInput('navigation_path')}
                  ></sf-editor-input>
                `
                    : nothing
                }
              </div>
            `
        }
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-editor-action': SfEditorAction;
  }
}
