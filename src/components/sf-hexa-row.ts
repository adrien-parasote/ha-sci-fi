import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { bareButtonStyles } from '../styles/bare-button.js';
import { sciFiCommonStyles } from '../styles/common.js';
import { preventHeldEnter } from './buttons/sf-button.js';
import './sf-hexa-tile.js';

export interface HexaCell {
  id: string;
  /** What a screen reader and the tooltip call the cell. */
  name: string;
  state: string;
  selected: boolean;
  active: string;
  icon: string;
}

@customElement('sf-hexa-row')
export class SciFiHexaRow extends LitElement {
  static override styles = [
    sciFiCommonStyles,
    bareButtonStyles,
    css`
      :host {
        display: flex;
        flex-direction: row;
        column-gap: 5px;
        justify-content: center;
        align-items: center;
        margin: 10px 0;
        flex: 1;
        --row-hexa-width: var(--sf-hexa-row-width, var(--sf-default-hexa-width, 100px));
        --row-selected-hexa-width: var(
          --sf-hexa-row-selected-width,
          var(--sf-selected-hexa-width, 120px)
        );
        --row-icon-width: var(--sf-hexa-row-icon-width, var(--sf-icon-size-md, 24px));
        --row-icon-height: var(
          --sf-hexa-row-icon-height,
          var(--sf-icon-size-md, 24px)
        );
        --row-icon-selected-width: var(
          --sf-hexa-row-icon-selected-width,
          var(--sf-icon-size-lg, 36px)
        );
        --row-icon-selected-height: var(
          --sf-hexa-row-icon-selected-height,
          var(--sf-icon-size-lg, 36px)
        );
        --row-icon-off-color: var(
          --sf-hexa-row-icon-off-color,
          var(--sf-bg-secondary, rgba(255, 255, 255, 0.04))
        );
      }
      .cell {
        display: flex;
      }
      .cell:focus-visible {
        outline: none;
      }
      .cell:focus-visible sf-hexa-tile {
        --sf-hexa-border-width: 10px;
        --sf-hexa-border: var(--sf-primary);
      }
      sf-hexa-tile {
        --sf-hexa-width: var(--row-hexa-width);
      }
      sf-hexa-tile.selected {
        --sf-hexa-width: var(--row-selected-hexa-width);
      }
      sf-hexa-tile .item-icon sf-icon {
        --icon-width: var(--row-icon-width);
        --icon-height: var(--row-icon-height);
      }
      sf-hexa-tile .item-icon.off sf-icon {
        --icon-color: var(--row-icon-off-color);
      }
      sf-hexa-tile .item-icon.on sf-icon {
        --icon-color: var(--sf-primary, #00d2ff) !important;
      }
      sf-hexa-tile.selected .item-icon sf-icon {
        --icon-width: var(--row-icon-selected-width);
        --icon-height: var(--row-icon-selected-height);
      }
    `,
  ];

  @property({ type: Array })
  cells: HexaCell[] = [];

  protected override render(): TemplateResult | TemplateResult[] {
    return this.cells.map((cell) => {
      return html`<button
        type="button"
        class="cell bare"
        aria-label=${cell.name}
        title=${cell.name}
        aria-current=${cell.selected ? 'true' : nothing}
        @click="${() => this.__onCellSelect(cell)}"
        @keydown=${preventHeldEnter}
      >
        <sf-hexa-tile
          active-tile
          state="${cell.state}"
          class="${cell.selected ? 'selected' : ''}"
        >
          <span class="item-icon ${cell.active}">
            <sf-icon aria-hidden="true" .icon=${cell.icon}></sf-icon>
          </span>
        </sf-hexa-tile>
      </button>`;
    });
  }

  private __onCellSelect(cell: HexaCell): void {
    this.dispatchEvent(
      new CustomEvent('cell-selected', {
        bubbles: true,
        composed: true,
        detail: {
          cell: cell,
        },
      })
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-hexa-row': SciFiHexaRow;
  }
}
