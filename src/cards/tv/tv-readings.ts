/**
 * tv-readings.ts — what the tv card reads in Home Assistant, and the words it
 * says it with. Spec: docs/specs/cards/tv.md.
 */
import {msg} from '@lit/localize';

import type {
  HassEntity,
  HassEntityAttributes,
  HomeAssistantExt,
} from '../../types/ha.js';
import {isUnusable} from '../../utils/entity-state.js';
import type {SciFiTVConfig} from './config.js';

/** What the television plays, as far as Home Assistant says. */
interface TvMedia {
  readonly sourceLabel: string | undefined;
  readonly mediaTitle: string | undefined;
  readonly appName: string | undefined;
  readonly appId: string | undefined;
}

/** Everything the card draws from Home Assistant, read once per render. */
export interface TvViewModel extends TvMedia {
  readonly isUnavailable: boolean;
  readonly isOff: boolean;
  readonly isOn: boolean;
  /** From 0 to 1. */
  readonly volume: number;
}

export function readTvView(
  hass: HomeAssistantExt,
  config: SciFiTVConfig,
  tvState: HassEntity
): TvViewModel {
  const isUnavailable = isUnusable(tvState.state);
  const isOff = tvState.state === 'off';

  // Volume comes from volume_entity when configured, otherwise the main entity.
  const volState = hass.states[config.volume_entity || config.entity];
  const volume = volState?.attributes?.volume_level;
  const appState = hass.states[config.app_entity || config.entity];

  return {
    isUnavailable,
    isOff,
    isOn: !isOff && !isUnavailable,
    volume: volume !== undefined ? Number(volume) : 0,
    ...readMedia(appState, volState, tvState),
  };
}

/** The app entity first; when it says nothing (an idle cast), the volume entity, then the television. */
function readMedia(
  appState: HassEntity | undefined,
  volState: HassEntity | undefined,
  tvState: HassEntity
): TvMedia {
  const app = mediaOf(appState?.attributes);
  if (nowPlaying(app)) return app;
  const sound = mediaOf(volState?.attributes);
  const tv = mediaOf(tvState.attributes);
  return {
    sourceLabel: sound.sourceLabel ?? tv.sourceLabel,
    mediaTitle: sound.mediaTitle ?? tv.mediaTitle,
    appName: sound.appName ?? tv.appName,
    appId: sound.appId ?? tv.appId,
  };
}

function mediaOf(attributes: HassEntityAttributes | undefined): TvMedia {
  return {
    sourceLabel: asText(attributes?.source),
    mediaTitle: asText(attributes?.media_title),
    appName: asText(attributes?.app_name),
    appId: asText(attributes?.app_id),
  };
}

/** An attribute as text: an integration may give a number, which has no text method. */
export function asText(value: unknown): string | undefined {
  return value === undefined || value === null || value === ''
    ? undefined
    : String(value);
}

// ── What the card says of it ──────────────────────────────────────────────────

function nowPlaying(media: TvMedia): string | undefined {
  return media.mediaTitle || media.appName || media.sourceLabel || media.appId;
}

/** The line under the volume. */
export function dialTitle(vm: TvViewModel): string {
  if (vm.isUnavailable) return msg('SYSTEM OFFLINE');
  if (vm.isOff) return msg('STANDBY');
  return nowPlaying(vm) || msg('SYSTEM ONLINE');
}

export function playingStatus(vm: TvViewModel): string {
  if (vm.isUnavailable) return msg('DISCONNECTED');
  if (vm.isOff) return msg('STANDBY');
  return nowPlaying(vm) || msg('IDLE');
}

export function transmissionStatus(vm: TvViewModel): string {
  if (vm.isUnavailable) return msg('OFFLINE');
  return [msg('ACTIVE'), msg('STANDBY')][vm.isOff ? 1 : 0] as string;
}

export function powerButtonTitle(isOn: boolean): string {
  return [msg('Turn On'), msg('Turn Off')][isOn ? 1 : 0] as string;
}
