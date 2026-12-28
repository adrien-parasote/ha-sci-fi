/**
 * <sf-editor-accordion> — Collapsible group panel for card editors.
 *
 * Port fidèle du composant JS legacy sci-fi-accordion-card (issue-13).
 * Visual: border bleu-cyan, header gradient dark + uppercase, chevron ❯ rotatif.
 *
 * Dispatches 'input-update' { type:'remove', id: elementId } when delete button clicked.
 *
 * Spec 10 § sf-editor-accordion
 */
import {localized, msg} from '@lit/localize';
import {LitElement, type TemplateResult, css, html, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';

import type {InputUpdateDetail} from './sf-editor-input.js';

import '../../components/sf-icon/sf-icon.js';
import '../../components/buttons/sf-button.js';

import {reducedMotionStyles} from '../../styles/reduced-motion.js';

@localized()
@customElement('sf-editor-accordion')
export class SfEditorAccordion extends LitElement {
  @property({type: String}) override title = '';
  @property({type: String}) icon = '';
  @property({type: Boolean, reflect: true}) open = false;
  @property({attribute: 'element-id', type: String}) elementId = 'ac';
  @property({type: Boolean}) deletable = false;

  static override styles = [
    css`
    :host {
      display: block;
      width: 100%;
    }

    /* ── Outer wrapper (delete button sits next to the accordion) ────────── */
    .row {
      display: flex;
      flex-direction: row;
      flex: 1;
      gap: 10px;
    }

    /* ── Accordion box ───────────────────────────────────────────────────── */
    .accordion {
      flex: 1;
      border: var(--editor-border-width, 1px) solid var(--editor-accordion-border, rgb(102, 156, 210));
      overflow: hidden;
      border-radius: var(--editor-radius, 5px);
      width: 100%;
    }

    /* ── Checkbox (hidden, drives open/close via CSS) ────────────────────── */
    .tab {
      position: relative;
    }

    .tab input[type="checkbox"] {
      position: absolute;
      opacity: 0;
      z-index: -1;
    }

    /* ── Content panel ───────────────────────────────────────────────────── */
    .content {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.35s ease;
    }

    .content > div {
      padding: 10px 10px 30px 10px;
      margin: 0;
      display: flex;
      flex-direction: column;
      row-gap: 10px;
    }

    .tab input:checked ~ .content {
      max-height: 9999px; /* large enough; fit-content not animatable */
    }

    /* A closed panel is out of reach of Tab and screen readers. Never "visible" when open:
       that would show an open panel inside a closed one. */
    .tab input:not(:checked) ~ .content {
      visibility: hidden;
      transition: max-height 0.35s ease, visibility 0.35s;
    }

    /* ── Label (clickable header) ────────────────────────────────────────── */
    .label {
      display: flex;
      background: linear-gradient(
        to bottom,
        var(--editor-accordion-shade-top, rgba(0, 0, 0, 0.7)) 0%,
        var(--editor-accordion-shade-bottom, rgba(0, 0, 0, 0.2)) 100%
      );
      background-color: var(--editor-accordion-header-bg, rgba(102, 156, 210, 0.5));
      cursor: pointer;
      justify-content: space-between;
      padding: 10px;
      text-transform: uppercase;
      font-size: var(--editor-font-small, 12px);
      user-select: none;
    }

    .label > .label-left {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 10px;
      color: var(--editor-accordion-border, rgb(102, 156, 210));
    }

    .label:hover > .label-left {
      color: var(--editor-accordion-accent, rgb(105, 211, 251));
    }

    /* Chevron via ::after pseudo-element — rotates when checked */
    .label::after {
      content: '❯';
      width: 1em;
      height: 1em;
      text-align: center;
      align-self: center;
      color: var(--editor-accordion-border, rgb(102, 156, 210));
      transform: rotate(90deg);
      transition: transform 0.35s ease;
    }

    .tab input:checked + .label::after {
      transform: rotate(270deg);
    }

    .tab input:not(:checked) + .label:hover::after {
      animation: bounce 0.5s infinite;
    }

    /* Icon sizing inside label */
    .label sf-icon {
      --icon-width:  16px;
      --icon-height: 16px;
      --icon-color:  var(--editor-accordion-border, rgb(102, 156, 210));
    }

    .label:hover sf-icon {
      --icon-color: var(--editor-accordion-accent, rgb(105, 211, 251));
    }

    /* ── Delete button (sits to the right of the accordion box) ─────────── */
    .delete {
      margin-top: 6px;
      display: flex;
      align-items: flex-start;
    }

    /* Target sf-button from within accordion shadow DOM.
       Custom properties set here override sf-button's own :host defaults. */
    .delete sf-button {
      --btn-icon-color: var(--editor-accordion-border, rgb(102, 156, 210));
    }

    .delete sf-button:hover {
      --btn-icon-color: var(--editor-error, #ff4444);
    }

    @keyframes bounce {
      25%  { transform: rotate(90deg) translate(0.25rem); }
      75%  { transform: rotate(90deg) translate(-0.25rem); }
    }
  `,
    reducedMotionStyles,
  ];

  private _onDelete(e: Event): void {
    e.stopPropagation();
    this.dispatchEvent(
      new CustomEvent<InputUpdateDetail>('input-update', {
        bubbles: true,
        composed: true,
        detail: {
          id: this.elementId,
          kind: 'accordion',
          value: this.elementId,
          type: 'remove',
        },
      })
    );
  }

  override render(): TemplateResult {
    const checkboxId = `accordion-${this.elementId || 'ac'}`;
    return html`
      <div class="row">
        <section class="accordion">
          <div class="tab">
            <input
              type="checkbox"
              name="accordion-1"
              id="${checkboxId}"
              ?checked="${this.open}"
              @change="${(e: Event) => {
                const checked = (e.target as HTMLInputElement).checked;
                this.open = checked;
                this.dispatchEvent(
                  new CustomEvent('sf-accordion-toggle', {
                    bubbles: true,
                    composed: true,
                    detail: {open: checked},
                  })
                );
              }}"
            />
            <label class="label" for="${checkboxId}">
              <div class="label-left">
                ${
                  this.icon
                    ? html`<sf-icon icon="${this.icon}"></sf-icon>`
                    : nothing
                }
                <div>${this.title}</div>
              </div>
            </label>
            <div class="content">
              <div><slot></slot></div>
            </div>
          </div>
        </section>

        ${
          this.deletable
            ? html`
            <div class="delete">
              <sf-button
                icon="mdi:delete-outline"
                label=${msg('Delete')}
                style="--btn-icon-size: 22px;"
                @button-click="${this._onDelete}"
              ></sf-button>
            </div>
          `
            : nothing
        }
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-editor-accordion': SfEditorAccordion;
  }
}
