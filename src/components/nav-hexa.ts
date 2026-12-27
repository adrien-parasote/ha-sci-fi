/**
 * nav-hexa.ts — one hexagon of the floor navigation, a native button.
 *
 * The lights card draws its floors and its rooms with it, the water-management card its
 * floors. A template and not an element: the card that draws it styles it, with the
 * sheet of `src/styles/floor-nav.ts`, handed on here, then with its own.
 */

import { html, nothing, type TemplateResult } from 'lit';
import type { HomeAssistantExt } from '../types/ha.js';
import { preventHeldEnter } from './buttons/sf-button.js';

export { floorNavStyles } from '../styles/floor-nav.js';

// SVG hexagon points (pointy-top, portrait orientation)
const HEXA_BG = '66,2 130,42 130,122 66,162 2,122 2,42';
const HEXA_BORDER = '66,4 128,43 128,121 66,160 4,121 4,43';

/** One entry of the navigation: a floor, or a room of the shown floor. */
export interface NavHexa {
  /** The class its card styles it with. */
  readonly className: string;
  readonly name: string;
  readonly icon: string;
  readonly isSelected: boolean;
  readonly isActive: boolean;
  readonly connection: HomeAssistantExt['connection'];
  readonly onSelect: () => void;
}

export function renderNavHexa(hexa: NavHexa): TemplateResult {
  return html`
    <button
      type="button"
      class="${hexa.className} bare"
      data-selected="${hexa.isSelected}"
      data-active="${hexa.isActive}"
      aria-label="${hexa.name}"
      aria-current=${hexa.isSelected ? 'true' : nothing}
      title="${hexa.name}"
      @click=${hexa.onSelect}
      @keydown=${preventHeldEnter}
    >
      <svg viewBox="0 0 132 164">
        <polygon class="hexa-bg" points="${HEXA_BG}" />
        <polygon class="hexa-border" points="${HEXA_BORDER}" />
      </svg>
      <span class="hexa-content">
        <sf-icon .icon="${hexa.icon}" .connection="${hexa.connection}"></sf-icon>
      </span>
    </button>
  `;
}
