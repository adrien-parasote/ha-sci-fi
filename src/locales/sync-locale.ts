import type {HomeAssistantExt} from '../types/ha.js';
import {getLocale, setLocale} from './localization.js';

/**
 * Follows the language of Home Assistant: French when it is French, else English.
 * Elements repaint through `updateWhenLocaleChanges`, so there is nothing to wait for.
 */
export function syncLocale(hass: HomeAssistantExt | undefined): void {
  const language = hass?.locale?.language;
  if (typeof language !== 'string') return;
  const target =
    (language.split('-')[0] ?? '').toLowerCase() === 'fr' ? 'fr' : 'en';
  if (target === getLocale()) return;
  setLocale(target).catch((e: unknown) =>
    console.error(`Error loading locale ${target}:`, e)
  );
}
