/**
 * volume-dial.ts — the volume dial of the tv card: its drawing, and the finger
 * that turns it. Spec: docs/specs/cards/tv.md § 1. The Orbital Volume Dial.
 */
import {msg} from '@lit/localize';
import {
  type LitElement,
  type ReactiveController,
  type TemplateResult,
  html,
  svg,
} from 'lit';

import {type TvViewModel, dialTitle} from './tv-readings.js';

/** Radial bounds of the volume ring in SVG units: the inner dashed grid circle, and just past the outer one. */
const DIAL_MIN_RADIUS = 55;
const DIAL_MAX_RADIUS = 100;
/** One call per 80 ms at most while dragging: what is skipped last is sent at the release. */
const CALL_INTERVAL_MS = 80;

// ── Geometry ──────────────────────────────────────────────────────────────────

/** Volume-arc geometry for the orbital dial. */
interface DialGeometry {
  readonly strokeLength: number;
  readonly dashOffset: number;
  readonly satelliteX: number;
  readonly satelliteY: number;
}

/**
 * 270-degree sweep on a r=75 circle. Circumference = 2 * PI * 75 = 471.24,
 * so the full stroke is 270/360 * 471.24 = 353.43 and the offset runs from
 * 353.43 (0%) down to 0 (100%). A muted-but-on dial keeps a 3-degree arc
 * (3/270 = 0.011) so it never collapses to zero length.
 */
function computeDialGeometry(volume: number, isOn: boolean): DialGeometry {
  const strokeLength = (270 / 360) * (2 * Math.PI * 75);
  const normalizedVol = volume <= 0.0 && isOn ? 0.011 : volume;
  const angleRad = ((225 - normalizedVol * 270) * Math.PI) / 180;
  return {
    strokeLength,
    dashOffset: strokeLength - normalizedVol * strokeLength,
    satelliteX: 100 + 75 * Math.cos(angleRad),
    satelliteY: 100 - 75 * Math.sin(angleRad),
  };
}

/** The volume a point of the 200 x 200 viewBox stands for, or null off the ring. */
function volumeAt(svgX: number, svgY: number): number | null {
  const cx = 100;
  const cy = 100;

  // Only the ring drives the volume: the readout inside the inner grid circle
  // and the corners outside the dial are ignored.
  const radius = Math.hypot(svgX - cx, svgY - cy);
  if (radius < DIAL_MIN_RADIUS || radius > DIAL_MAX_RADIUS) return null;

  // Angle math & clamp
  const thetaDeg = Math.atan2(svgY - cy, svgX - cx) * (180 / Math.PI);

  // Shift origin so +135deg (bottom-left, the arc start in SVG coordinates, y down) corresponds to 0deg
  const shiftedDeg = (thetaDeg - 135 + 360) % 360;

  // Dead-zone clamp: if pointer lands in bottom 90-degree gap, snap to nearest end
  const clampedDeg =
    shiftedDeg > 270 ? (shiftedDeg > 315 ? 0 : 270) : shiftedDeg;

  return Math.round((clampedDeg / 270) * 100) / 100;
}

// ── Gesture ───────────────────────────────────────────────────────────────────

/** What the dial commands. */
interface VolumeTarget {
  takesVolume(): boolean;
  sendVolume(volume: number): void;
}

/** The finger on the dial: the volume it points at, and when that volume is sent. */
export class VolumeDial implements ReactiveController {
  private _activePointerId: number | null = null;
  private _localVolume: number | null = null;
  private _lastVolumeCall = 0;
  /** The last volume the current drag sent. */
  private _sentVolume: number | null = null;

  constructor(
    private readonly _host: LitElement,
    private readonly _target: VolumeTarget
  ) {
    _host.addController(this);
  }

  /** The volume under the finger, or null when none is on the ring. */
  get volume(): number | null {
    return this._localVolume;
  }

  hostDisconnected(): void {
    this._endDrag();
  }

  onPointerDown(e: PointerEvent): void {
    if (!this._target.takesVolume()) return;

    const dialSvg = this._dialSvg;
    if (dialSvg) {
      e.preventDefault();
      dialSvg.setPointerCapture(e.pointerId);
      this._activePointerId = e.pointerId;
      this._setLocalVolume(null);
      this._sentVolume = null;
      this._handleDrag(e);
    }
  }

  onPointerMove(e: PointerEvent): void {
    if (this._activePointerId === e.pointerId) {
      if (!this._target.takesVolume()) return;
      e.preventDefault();
      this._handleDrag(e);
    }
  }

  onPointerUp(e: PointerEvent): void {
    if (this._activePointerId === e.pointerId) {
      e.preventDefault();
      this._dialSvg?.releasePointerCapture(e.pointerId);
      this._sendReleasedVolume();
      this._endDrag();
    }
  }

  /** Looked up at each event: the card stops drawing the dial when the television is gone. */
  private get _dialSvg(): SVGSVGElement | null {
    return this._host.renderRoot.querySelector<SVGSVGElement>('.dial-svg');
  }

  private _handleDrag(e: PointerEvent): void {
    // Coordinate conversion (DOM -> SVG viewbox)
    const bbox = this._dialSvg?.getBoundingClientRect();
    if (!bbox || bbox.width === 0 || bbox.height === 0) return;
    const volume = volumeAt(
      ((e.clientX - bbox.left) / bbox.width) * 200,
      ((e.clientY - bbox.top) / bbox.height) * 200
    );
    if (volume === null) return;

    this._setLocalVolume(volume);
    if (Date.now() - this._lastVolumeCall >= CALL_INTERVAL_MS)
      this._sendVolume(volume);
  }

  /** The volume the dial shows at the end of a drag, when the throttle kept it back. */
  private _sendReleasedVolume(): void {
    const volume = this._localVolume;
    if (
      volume !== null &&
      volume !== this._sentVolume &&
      this._target.takesVolume()
    )
      this._sendVolume(volume);
  }

  private _sendVolume(volume: number): void {
    this._lastVolumeCall = Date.now();
    this._sentVolume = volume;
    this._target.sendVolume(volume);
  }

  private _endDrag(): void {
    this._activePointerId = null;
    this._setLocalVolume(null);
  }

  private _setLocalVolume(volume: number | null): void {
    const before = this._localVolume;
    if (volume === before) return;
    this._localVolume = volume;
    // Named, so that the card redraws even when the same update brings a `hass`
    // that changes none of its entities.
    this._host.requestUpdate('volumeDial', before);
  }
}

// ── Drawing ───────────────────────────────────────────────────────────────────

export function renderVolumeDial(
  vm: TvViewModel,
  dial: VolumeDial
): TemplateResult {
  const dimmed = vm.isOff || vm.isUnavailable;
  const volume = dial.volume ?? vm.volume;
  const geometry = computeDialGeometry(volume, vm.isOn);
  return html`
    <svg
      class="dial-svg"
      viewBox="0 0 200 200"
      @pointerdown="${(e: PointerEvent) => dial.onPointerDown(e)}"
      @pointermove="${(e: PointerEvent) => dial.onPointerMove(e)}"
      @pointerup="${(e: PointerEvent) => dial.onPointerUp(e)}"
      @pointercancel="${(e: PointerEvent) => dial.onPointerUp(e)}"
    >
      <!-- Radar grid markings -->
      <circle cx="100" cy="100" r="95" class="dial-grid" stroke-dasharray="2, 6"/>
      <circle cx="100" cy="100" r="55" class="dial-grid" stroke-dasharray="1, 4"/>

      <!-- Central sci-fi planet with ring -->
      <g class="planet-group">
        <ellipse cx="100" cy="100" rx="32" ry="6" transform="rotate(-25 100 100)" class="planet-ring-back" />
        <circle cx="100" cy="100" r="18" class="planet-body" />
        <path d="M 68 100 A 32 6 0 0 0 132 100" transform="rotate(-25 100 100)" class="planet-ring-front" />
        <g transform="rotate(-25 100 100)">
          <circle cx="100" cy="100" r="2.5" class="planet-orbit-satellite ${dimmed ? 'is-off' : ''}" />
        </g>
      </g>

      <!-- Background dial track (opening at bottom-center: starts -135deg, sweeps 270deg) -->
      <path d="M 46.97 153.03 A 75 75 0 1 1 153.03 153.03" class="dial-track" />

      <!-- Active dial sweep -->
      <path
        d="M 46.97 153.03 A 75 75 0 1 1 153.03 153.03"
        class="dial-active ${dimmed ? 'is-off' : ''}"
        stroke-dasharray="${geometry.strokeLength}"
        stroke-dashoffset="${geometry.dashOffset}"
        opacity="${dimmed ? 0.2 : volume <= 0.0 ? 0.4 : 1.0}"
      />

      <!-- Orbit satellite marker -->
      ${
        vm.isOn
          ? svg`<circle cx="${geometry.satelliteX}" cy="${geometry.satelliteY}" r="5" class="dial-satellite" />`
          : ''
      }
    </svg>

    <!-- Core volume state reading -->
    <div class="dial-label-container">
      <span class="dial-value ${dimmed ? 'is-off' : ''}">
        ${vm.isUnavailable ? '---' : vm.isOff ? msg('OFF') : `${Math.round(volume * 100)}%`}
      </span>
      <span class="dial-title">${dialTitle(vm)}</span>
    </div>
  `;
}
