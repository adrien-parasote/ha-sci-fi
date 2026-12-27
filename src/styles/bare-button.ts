/**
 * Removes the native look of a `<button>`, so that a component draws it as it would a plain element.
 * One class only: placed after the common sheet and before the component's own rules, it outranks
 * the `button` rule of the first and yields to any class of the second.
 */

import { css } from 'lit';

export const bareButtonStyles = css`
  .bare {
    appearance: none;
    margin: 0;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    color: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    text-align: inherit;
    text-shadow: inherit;
    cursor: inherit;
    transition: none;
    box-sizing: content-box;
  }
`;
