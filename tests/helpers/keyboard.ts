/**
 * keyboard — moves the focus and presses keys the way a browser does.
 * happy-dom sends the key events but never turns Enter or Space into the click of a button: this
 * helper does, and only for what a browser would click, an enabled native `<button>` that has the
 * focus and whose key was not prevented.
 */

interface KeyOptions {
  /** One of the events a browser sends while the key is held down. */
  repeat?: boolean;
  shift?: boolean;
}

/** The button whose Space was pressed and not prevented: the release clicks it, and it alone. */
let armedBySpace: Element | null = null;

/** Lets every nested component draw. */
export const settle = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

/** The element that has the focus, through the shadow roots. */
export function focused(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement)
    active = active.shadowRoot.activeElement;
  return active;
}

/** What a screen reader calls the element, as far as this repository names its buttons. */
export function nameOf(element: Element | null): string {
  return (
    element?.getAttribute('aria-label') ??
    element?.textContent?.replace(/\s+/g, ' ').trim() ??
    ''
  );
}

function childrenOf(node: Element | ShadowRoot): Element[] {
  if (node instanceof HTMLSlotElement && node.assignedElements().length > 0)
    return node.assignedElements();
  if (node instanceof Element && node.shadowRoot)
    return [...node.shadowRoot.children];
  return [...node.children];
}

/** The buttons Tab reaches under `root`, in the order they are drawn. */
export function tabStops(root: Element | ShadowRoot): HTMLButtonElement[] {
  return childrenOf(root).flatMap((child) =>
    child instanceof HTMLButtonElement
      ? child.disabled || child.getAttribute('tabindex') === '-1'
        ? []
        : [child]
      : tabStops(child)
  );
}

function send(
  type: 'keydown' | 'keyup',
  key: string,
  {repeat = false, shift = false}: KeyOptions = {}
): KeyboardEvent {
  const event = new KeyboardEvent(type, {
    key,
    repeat,
    shiftKey: shift,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  (focused() ?? document.body).dispatchEvent(event);
  return event;
}

const isEnabledButton = (
  element: Element | null
): element is HTMLButtonElement =>
  element instanceof HTMLButtonElement && !element.disabled;

/** Sends one `keydown` to the element that has the focus, then the click a browser adds to Enter. */
export async function keyDown(
  key: string,
  options: KeyOptions = {}
): Promise<KeyboardEvent> {
  const target = focused();
  const event = send('keydown', key, options);
  if (isEnabledButton(target) && !event.defaultPrevented) {
    if (key === 'Enter') target.click();
    if (key === ' ') armedBySpace = target;
  }
  await settle();
  return event;
}

/** Releases the key on the element that has the focus now, then the click a browser adds to Space. */
export async function keyUp(key: string): Promise<void> {
  const target = focused();
  const event = send('keyup', key);
  const armed = armedBySpace;
  if (key === ' ') armedBySpace = null;
  if (
    key === ' ' &&
    armed === target &&
    isEnabledButton(target) &&
    !event.defaultPrevented
  )
    target.click();
  await settle();
}

/** Presses and releases a key; `held` is how many times the key repeats before the release. */
export async function press(key: string, held = 0): Promise<void> {
  await keyDown(key);
  for (let i = 0; i < held; i++) await keyDown(key, {repeat: true});
  await keyUp(key);
}

/** Presses Tab: the focus goes to the button after (or before) the one that has it once the page heard the key. */
export async function tab(
  root: Element | ShadowRoot,
  {shift = false} = {}
): Promise<Element | null> {
  const event = await keyDown('Tab', {shift});
  if (!event.defaultPrevented) {
    const stops = tabStops(root);
    const at = stops.findIndex((stop) => stop === focused());
    const from = shift && at < 0 ? stops.length : at;
    const next = stops[from + (shift ? -1 : 1)];
    if (next) next.focus();
    else (focused() as HTMLElement | null)?.blur();
  }
  await keyUp('Tab');
  return focused();
}

/** Presses Tab from the start of `root` until the focus is on the button called `name`. */
export async function tabTo(
  root: Element | ShadowRoot,
  name: string
): Promise<HTMLButtonElement> {
  (focused() as HTMLElement | null)?.blur();
  const seen: string[] = [];
  for (let left = tabStops(root).length; left > 0; left--) {
    const reached = await tab(root);
    if (reached instanceof HTMLButtonElement && nameOf(reached) === name)
      return reached;
    seen.push(nameOf(reached));
  }
  throw new Error(
    `Tab never reaches « ${name} », only: ${seen.map((n) => `« ${n} »`).join(', ')}`
  );
}
