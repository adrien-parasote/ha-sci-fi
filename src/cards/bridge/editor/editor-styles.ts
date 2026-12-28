/** Styles of the bridge editor, on top of the ones every card editor shares. */
import {css} from 'lit';

export const bridgeEditorStyles = css`
  /* ── Editor layout ──────────────────────────────────────────────── */
  .editor-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
  }

  /* Each accordion section */
  sf-editor-accordion {
    width: 100%;
  }

  /* Panel content */
  .panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 0 8px;
  }

  /* Sub-section header */
  .sub-title {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--secondary-text-color, rgba(224,232,255,0.55));
    margin: 8px 0 4px;
    padding-bottom: 4px;
    border-bottom: 1px solid rgba(0,210,255,0.15);
  }

  /* Row with multiple fields + delete button */
  .list-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
    border-radius: 6px;
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(0,210,255,0.12);
    position: relative;
  }

  /* Row of inputs inside list-row (label, icon…) */
  .field-row {
    display: flex;
    flex-direction: row;
    gap: 6px;
  }

  .field-row > * {
    flex: 1;
    min-width: 0;
  }

  /* Add / action buttons */
  .btn-add {
    background: none;
    border: 1px dashed rgba(0,210,255,0.4);
    border-radius: 6px;
    color: var(--secondary-text-color, rgba(224,232,255,0.6));
    cursor: pointer;
    padding: 6px 12px;
    font-size: 0.8rem;
    width: 100%;
    text-align: left;
    transition: background 150ms, color 150ms;
    font-family: inherit;
  }

  .btn-add:hover {
    background: rgba(0,210,255,0.06);
    color: var(--primary-text-color, #e0e8ff);
  }

  .btn-action {
    background: none;
    border: 1px solid rgba(0,210,255,0.3);
    border-radius: 6px;
    color: rgba(0,210,255,0.8);
    cursor: pointer;
    padding: 6px 14px;
    font-size: 0.78rem;
    font-family: inherit;
    transition: background 150ms;
  }

  .btn-action:hover {
    background: rgba(0,210,255,0.08);
  }

  .btn-delete {
    align-self: flex-end;
    background: none;
    border: none;
    color: rgba(224,232,255,0.4);
    cursor: pointer;
    font-size: 0.75rem;
    padding: 2px 6px;
    font-family: inherit;
    border-radius: 4px;
    transition: color 150ms;
  }

  .btn-delete:hover {
    color: var(--error-color, #ff4444);
  }

  .btn-row {
    display: flex;
    flex-direction: row;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 4px;
  }

  /* Dropdown inline (type selector) */
  sf-editor-dropdown {
    flex: 1;
  }
`;
