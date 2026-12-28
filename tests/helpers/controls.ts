/**
 * controls — acts on the shared components the way a person does, through their inner element.
 * Dispatching the component's own event instead keeps a test green when the card listens to
 * another one.
 */
import type {LitElement} from 'lit';

const inner = <T extends Element>(host: Element, selector: string): T => {
  const found = host.shadowRoot?.querySelector<T>(selector);
  if (!found) throw new Error(`<${host.localName}> renders no ${selector}`);
  return found;
};

/** Presses an `sf-button` or an `sf-button-card`. */
export function clickButton(host: Element): void {
  inner<HTMLElement>(host, '.btn').click();
}

/** Types in an `sf-editor-input`. */
export function typeInto(host: Element, value: string): void {
  const input = inner<HTMLInputElement>(host, 'input');
  input.value = value;
  input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
}

/** Opens an `sf-editor-dropdown-icon`, filters on `name` and picks the first icon left. */
export async function pickIcon(host: LitElement, name: string): Promise<void> {
  inner(host, 'input').dispatchEvent(new Event('focus'));
  typeInto(host, name);
  await host.updateComplete;
  inner(host, '.dropdown-item').dispatchEvent(
    new MouseEvent('mousedown', {bubbles: true, cancelable: true})
  );
}
