/**
 * Nothing moves when the system asks for reduced motion.
 * The sheet is for a shadow root that animates by CSS; one whose element rests off its place
 * without its animation gives that place itself. What a script starts asks the function.
 */
import { css } from 'lit';

export const reducedMotionStyles = css`
  @media (prefers-reduced-motion: reduce) {
    :host, *, *::before, *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  }
`;

/** For what no CSS rule stops: an SVG timeline, a drawing on a canvas. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
