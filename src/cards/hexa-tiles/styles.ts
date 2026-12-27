import { css } from 'lit';

export const hexaTilesStyles = css`
  ha-card {
    background: var(--ha-card-background, #000000) !important;
    border: var(--ha-card-border, none) !important;
    padding: var(--sf-spacing-md) 0;
    display: block;
    width: 100%;
    height: 100% !important;
    min-height: 100vh;
    box-sizing: border-box;
  }

  .container {
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }

  .header {
    display: flex;
    flex-direction: row;
    column-gap: 16px;
    margin-bottom: var(--sf-spacing-md);
    padding: 0 var(--sf-spacing-md);
    align-items: center;
    width: 100%;
    box-sizing: border-box;
  }
  .avatar-container {
    position: relative;
    width: 60px;
    height: 60px;
  }
  .avatar {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2px solid var(--sf-primary, #00d2ff);
    box-shadow: 0 0 8px var(--sf-primary, #00d2ff);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--sf-bg-secondary);
    position: relative;
  }
  .avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .avatar-initials {
    font-size: 1.5rem;
    font-weight: bold;
    color: var(--sf-primary, #00d2ff);
  }
  .status-badge {
    position: absolute;
    top: -6px;
    right: -6px;
    width: 26px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .status-badge sf-icon {
    --icon-width: 22px;
    --icon-height: 22px;
    --icon-color: var(--sf-primary, #00d2ff);
  }
  .header-info {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .header-message {
    font-size: 0.8rem;
    color: var(--sf-primary, #00d2ff);
    margin-bottom: 2px;
    text-transform: capitalize;
  }
  .header-name {
    font-size: 1.2rem;
    font-weight: bold;
    color: var(--sf-text-primary, #e0e8ff);
    text-shadow: 0 0 6px var(--sf-primary, #00d2ff);
  }

  /* Icon mapping for Light DOM sf-icon */
  sf-icon svg, .sf-icon {
    width: var(--icon-width, 24px);
    height: var(--icon-height, 24px);
    fill: var(--icon-color, currentColor);
    display: inline-block;
  }

  :host {
    /* Hexa-tiles-only palette, one consumer (ADR-018 option B, ha-sci-fi-7ge9). */
    --sf-orange: #ff6b35;
    --sf-orange-dim: rgba(255,107,53,0.1);
    --sf-success-dim: rgba(0,255,157,0.1);
    --sf-warning-dim: rgba(255,214,10,0.1);
    --sf-error-dim: rgba(255,77,109,0.15);
    --sf-tile-active-bg: color-mix(in srgb, var(--sf-primary) 8%, transparent);
    --sf-tile-inactive-bg: rgba(16, 22, 38, 0.6);
    --tile-width: calc(100% / (var(--cols, 2) + 0.5));
    --tile-height: calc(var(--tile-width) * 1.1547);
    display: block;
    height: 100%;
  }
  .hexa-grid {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }
  .hexa-row {
    display: flex;
    flex-direction: row;
    justify-content: center;
    height: var(--tile-height);
    margin-bottom: calc(var(--tile-height) * -0.25);
    width: 100%;
  }
  .hexa-row:last-child {
    margin-bottom: 0;
  }

  /* Hexagon tile */
  .hexa-tile {
    position: relative;
    width: var(--tile-width);
    height: var(--tile-height);
    margin: 0;
    cursor: pointer;
    display: block;
    /* Per-state colour default; a tile with a matching states entry overrides it inline (FR-3). */
    --sf-tile-state-color: var(--sf-primary, #00d2ff);
    /* A hold on a phone must not select the label nor open the iOS callout (FR-8). */
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .hexa-half {
    width: calc(var(--tile-width) / 2);
    height: var(--tile-height);
    margin: 0;
  }
  .hexa-half svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .hexa-half svg polygon {
    fill: var(--sf-tile-inactive-bg, rgba(16, 22, 38, 0.6));
    stroke: var(--sf-border, rgba(0, 210, 255, 0.15));
    stroke-width: 1.5px;
  }

  /* SVG structures */
  .hexa-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .hexa-bg {
    transition: fill var(--sf-transition-fast);
  }
  .hexa-border {
    transition: stroke var(--sf-transition-fast), filter var(--sf-transition-fast);
    fill: none;
  }

  /* Active vs Inactive tile styles */
  .hexa-tile[data-active="true"] .hexa-bg {
    fill: var(--sf-tile-active-bg, rgba(0, 210, 255, 0.08));
    fill: var(--sf-tile-active-bg, color-mix(in srgb, var(--sf-primary) 8%, transparent));
  }
  .hexa-tile[data-active="true"] .hexa-border {
    stroke: var(--sf-primary, #00d2ff);
    stroke-width: 2px;
    filter: drop-shadow(0 0 4px var(--sf-primary, #00d2ff));
  }
  .hexa-tile[data-active="false"] .hexa-bg {
    fill: var(--sf-tile-inactive-bg, rgba(16, 22, 38, 0.6));
  }
  .hexa-tile[data-active="false"] .hexa-border {
    stroke: var(--sf-border, rgba(0, 210, 255, 0.15));
    stroke-width: 1.5px;
  }

  /* Hover effects */
  .hexa-tile:hover .hexa-border {
    stroke: var(--sf-primary, #00d2ff);
    filter: drop-shadow(0 0 6px var(--sf-primary, #00d2ff));
  }

  /* Center content */
  .hexa-content {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 6px;
    box-sizing: border-box;
    z-index: 2;
    pointer-events: none; /* Let clicks pass to the wrapper */
  }
  .hexa-content sf-icon {
    --icon-width: 56px;
    --icon-height: 56px;
    transition: color var(--sf-transition-fast), filter var(--sf-transition-fast);
  }
  .hexa-tile[data-active="true"] .hexa-content sf-icon {
    --icon-color: var(--sf-primary, #00d2ff);
    filter: drop-shadow(0 0 3px var(--sf-primary, #00d2ff));
  }
  .hexa-tile[data-active="false"] .hexa-content sf-icon {
    --icon-color: var(--sf-text-disabled, rgba(224, 232, 255, 0.3));
  }
  .hexa-tile.weather-tile[data-active="true"] .hexa-content sf-icon {
    --icon-color: var(--sf-warning, #ffd60a);
    filter: drop-shadow(0 0 3px var(--sf-warning, #ffd60a));
  }

  /* Alert-level border colors on weather tile */
  .hexa-tile.weather-tile[data-alert-level="yellow"] .hexa-border {
    stroke: var(--sf-warning, #ffd60a);
    stroke-width: 2px;
    filter: drop-shadow(0 0 6px var(--sf-warning, #ffd60a));
  }
  .hexa-tile.weather-tile[data-alert-level="orange"] .hexa-border {
    stroke: var(--sf-orange, #ff6b35);
    stroke-width: 2px;
    filter: drop-shadow(0 0 6px var(--sf-orange, #ff6b35));
  }
  .hexa-tile.weather-tile[data-alert-level="red"] .hexa-border {
    stroke: var(--sf-error);
    stroke-width: 2.5px;
    filter: drop-shadow(0 0 8px var(--sf-error));
  }

  /* The colour yields to the alert rules above; the width outweighs them. */
  .weather-tile:focus-visible {
    outline: none;
  }
  .weather-tile:focus-visible .hexa-border {
    stroke: var(--sf-primary, #00d2ff);
  }
  .hexa-tile.weather-tile:focus-visible .hexa-border {
    stroke-width: 5px;
  }
  .hexa-tile.weather-tile[data-alert-level="yellow"] .hexa-content sf-icon {
    --icon-color: var(--sf-warning, #ffd60a);
    filter: drop-shadow(0 0 4px var(--sf-warning, #ffd60a));
  }
  .hexa-tile.weather-tile[data-alert-level="orange"] .hexa-content sf-icon {
    --icon-color: var(--sf-orange, #ff6b35);
    filter: drop-shadow(0 0 4px var(--sf-orange, #ff6b35));
  }
  .hexa-tile.weather-tile[data-alert-level="red"] .hexa-content sf-icon {
    --icon-color: var(--sf-error);
    filter: drop-shadow(0 0 6px var(--sf-error));
  }

  .tile-label {
    font-size: 0.625rem;
    font-weight: 500;
    margin-top: 4px;
    max-width: 90%;
    line-height: 1.2;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    transition: color var(--sf-transition-fast);
  }
  .hexa-tile[data-active="true"] .tile-label {
    color: var(--sf-primary, #00d2ff);
    text-shadow: 0 0 5px var(--sf-primary, #00d2ff);
  }
  .hexa-tile[data-active="false"] .tile-label {
    color: var(--sf-text-disabled, rgba(224, 232, 255, 0.3));
  }

  /* ─── Quick actions (docs/specs/hexa-tiles-quick-actions/spec.md FR-10) ─── */

  .tile-subtitle {
    font-size: 0.5625rem;
    margin-top: 2px;
    max-width: 90%;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--sf-text-secondary, rgba(224, 232, 255, 0.6));
    transition: color var(--sf-transition-fast);
  }
  .hexa-content sf-icon.tile-mark {
    position: absolute;
    top: 14%;
    left: 50%;
    transform: translateX(-50%);
    --icon-width: 18px;
    --icon-height: 18px;
  }

  /* Per-state colour (FR-3): a custom property set through the CSSOM. */
  .hexa-tile[data-state-color="true"] .hexa-border {
    stroke: var(--sf-tile-state-color);
    stroke-width: 2px;
    filter: drop-shadow(0 0 4px var(--sf-tile-state-color));
  }
  .hexa-tile[data-state-color="true"] .hexa-content sf-icon {
    --icon-color: var(--sf-tile-state-color);
    filter: drop-shadow(0 0 3px var(--sf-tile-state-color));
  }
  .hexa-tile[data-state-color="true"] .tile-label,
  .hexa-tile[data-state-color="true"] .tile-subtitle {
    color: var(--sf-tile-state-color);
    text-shadow: none;
  }

  /* Error (FR-5): colour AND a mark, never colour alone. */
  .hexa-tile[data-error="true"] .hexa-border {
    stroke: var(--sf-error);
    stroke-width: 2px;
    filter: drop-shadow(0 0 4px var(--sf-error));
  }
  .hexa-tile[data-error="true"] .hexa-content sf-icon {
    --icon-color: var(--sf-error);
    filter: none;
  }
  .hexa-tile[data-error="true"] .tile-label,
  .hexa-tile[data-error="true"] .tile-subtitle {
    color: var(--sf-error);
    text-shadow: none;
  }

  /* No change (FR-7.3): a warning mark, distinct from a state configured in red. */
  .hexa-tile[data-no-change="true"] .hexa-content sf-icon.tile-mark {
    --icon-color: var(--sf-warning, #ffd60a);
    filter: none;
  }

  /* Pending / moving (FR-7, FR-7.5, FR-10): the tile blinks between its state colour and
     light blue (--sf-primary), one round trip every two seconds. A .tile-mark never blinks. */
  .hexa-tile[data-pending="true"] .hexa-border {
    animation: sf-hexa-pending 1s ease-in-out alternate infinite;
  }
  .hexa-tile[data-pending="true"] .hexa-content sf-icon:not(.tile-mark) {
    animation: sf-hexa-pending-icon 2s linear infinite;
  }
  @keyframes sf-hexa-pending {
    to {
      stroke: var(--sf-primary, #00d2ff);
      stroke-width: 3px;
      filter: drop-shadow(0 0 8px var(--sf-primary, #00d2ff));
    }
  }
  /* A custom property animates discretely: light blue over the middle half of the cycle. */
  @keyframes sf-hexa-pending-icon {
    50% { --icon-color: var(--sf-primary, #00d2ff); }
  }
  @media (prefers-reduced-motion: reduce) {
    .hexa-tile[data-pending="true"] .hexa-border {
      animation: none;
      stroke: var(--sf-primary, #00d2ff);
      stroke-dasharray: 6 4;
    }
    .hexa-tile[data-pending="true"] .hexa-content sf-icon:not(.tile-mark) {
      animation: none;
    }
  }

  /* Live region (FR-7.7): read by screen readers, not shown. */
  .sf-live {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .weather-alert {
    padding: var(--sf-spacing-sm);
    border-radius: var(--sf-radius-sm);
    margin-bottom: var(--sf-spacing-md);
    text-align: center;
    font-size: var(--sf-font-size-sm);
    font-weight: 600;
    width: calc(100% - 2 * var(--sf-spacing-md));
    box-sizing: border-box;
  }
  .weather-alert[data-level="green"] { background: var(--sf-success-dim, rgba(0,255,157,0.1)); color: var(--sf-accent-on, #00ff9d); }
  .weather-alert[data-level="yellow"] { background: var(--sf-warning-dim, rgba(255,214,10,0.1)); color: var(--sf-warning, #ffd60a); }
  .weather-alert[data-level="orange"] { background: var(--sf-orange-dim, rgba(255,107,53,0.1)); color: var(--sf-orange, #ff6b35); }
  .weather-alert[data-level="red"] { background: var(--sf-error-dim, rgba(255,77,109,0.15)); color: var(--sf-error); }
`;
