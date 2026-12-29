/**
 * tv-sources.ts — the sources written in the configuration of the tv card: which
 * are usable, which one plays, and the panel to choose one.
 * Spec: docs/specs/cards/tv.md.
 */
import {msg, str} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import {preventHeldEnter} from '../../components/buttons/sf-button.js';
import type {SciFiTVConfig} from './config.js';
import {type TvViewModel, asText} from './tv-readings.js';

// Honeycomb pointy-top hexagon points
const HEXA_BG = '22,1 43,13 43,38 22,50 1,38 1,13';
const HEXA_BORDER = '22,2 42,14 42,37 22,49 2,37 2,14';

export type TvSource = NonNullable<SciFiTVConfig['sources']>[number];

/** The usable entries of a hand-written `sources`: a name, or an action object. */
function usableSources(sources: unknown): TvSource[] {
  if (!Array.isArray(sources)) return [];
  return sources
    .filter((src: unknown) =>
      typeof src === 'object' ? src !== null : asText(src) !== undefined
    )
    .map(
      (src: unknown) =>
        (typeof src === 'object' ? src : String(src)) as TvSource
    );
}

function nameOf(src: TvSource): string | undefined {
  return asText(typeof src === 'string' ? src : src.name);
}

/** The first source whose name or media is what the television plays, or -1. */
function activeSourceIndex(
  sources: readonly TvSource[],
  vm: TvViewModel
): number {
  const playing = [vm.appName, vm.sourceLabel, vm.appId, vm.mediaTitle]
    .filter((v) => v !== undefined)
    .map((v) => v.toLowerCase());
  return sources.findIndex((src) => {
    const mediaId =
      typeof src === 'object' &&
      (src.data?.media_content_id || src.service_data?.media_content_id);
    const names = [nameOf(src), asText(mediaId || undefined)].map((v) =>
      v?.toLowerCase()
    );
    return playing.some((val) => names.includes(val));
  });
}

export function renderSourcesPanel(
  configured: unknown,
  vm: TvViewModel,
  onSelect: (source: TvSource) => void
): TemplateResult | string {
  const sources = usableSources(configured);
  if (sources.length === 0) return '';
  const activeIndex = activeSourceIndex(sources, vm);

  return html`
    <div class="sources-panel">
      ${sources.map((src, index) => {
        const srcName = nameOf(src) ?? msg(str`Source ${index + 1}`);
        return html`
          <button
            type="button"
            class="source-hexa bare"
            data-active="${index === activeIndex}"
            data-disabled="${!vm.isOn}"
            ?disabled=${!vm.isOn}
            aria-current=${index === activeIndex ? 'true' : nothing}
            title="${msg('Select Source')}: ${srcName}"
            @click="${() => onSelect(src)}"
            @keydown=${preventHeldEnter}
          >
            <svg viewBox="0 0 44 51">
              <polygon class="hexa-bg" points="${HEXA_BG}"/>
              <polygon class="hexa-border" points="${HEXA_BORDER}"/>
            </svg>
            <span class="hexa-content">${srcName}</span>
          </button>
        `;
      })}
    </div>
  `;
}
