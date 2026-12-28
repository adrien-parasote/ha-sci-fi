// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/components/editor-inputs/sf-editor-dropdown.js';
import '../../../src/components/editor-inputs/sf-editor-dropdown-entity.js';
import '../../../src/components/editor-inputs/sf-editor-dropdown-icon.js';
import '../../../src/components/editor-inputs/sf-editor-multi-entity.js';

import type {SfEditorDropdown} from '../../../src/components/editor-inputs/sf-editor-dropdown.js';

async function createElement(
  props: Partial<{
    label: string;
    value: string;
    icon: string;
    elementId: string;
    kind: string;
    disabled: boolean;
    items: unknown[];
    disabledFilter: boolean;
  }> = {}
): Promise<SfEditorDropdown> {
  const el = document.createElement('sf-editor-dropdown') as SfEditorDropdown;
  Object.assign(el, props);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

describe('sf-editor-dropdown', () => {
  it('renders with empty items list', async () => {
    const el = await createElement({items: []});
    expect(el.items).toEqual([]);
  });

  it('renders an input element', async () => {
    const el = await createElement({items: ['a', 'b']});
    const input = el.shadowRoot!.querySelector('input');
    expect(input).not.toBeNull();
  });

  it('shows value in input when not open', async () => {
    const el = await createElement({
      value: 'selected',
      items: ['selected', 'other'],
    });
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('selected');
  });

  it('dropdown menu is hidden when not focused', async () => {
    const el = await createElement({items: ['a', 'b']});
    // Dropdown only renders in DOM when _open=true (returns nothing when false)
    const menu = el.shadowRoot!.querySelector('.dropdown-menu');
    expect(menu).toBeNull();
  });

  it('dropdown menu appears after focus event', async () => {
    const el = await createElement({items: ['alpha', 'beta', 'gamma']});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    const menu = el.shadowRoot!.querySelector('.dropdown-menu');
    expect(menu).not.toBeNull();
  });

  it('renders all items when dropdown is open', async () => {
    const el = await createElement({items: ['one', 'two', 'three']});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    const dropItems = el.shadowRoot!.querySelectorAll('.dropdown-item');
    expect(dropItems.length).toBe(3);
  });

  it('TC-1006: filters items on input typing', async () => {
    const el = await createElement({items: ['apple', 'apricot', 'banana']});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    input.value = 'ap';
    input.dispatchEvent(new Event('input'));
    await el.updateComplete;

    const dropItems = el.shadowRoot!.querySelectorAll('.dropdown-item');
    expect(dropItems.length).toBe(2); // apple, apricot
  });

  it('typing does NOT dispatch input-update', async () => {
    const el = await createElement({elementId: 'dd1', items: ['a', 'b']});
    const received: CustomEvent[] = [];
    el.addEventListener('input-update', (e) => received.push(e as CustomEvent));

    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    input.value = 'a';
    input.dispatchEvent(new Event('input'));

    expect(received).toHaveLength(0);
  });

  it('dispatches input-update when item is selected via mousedown', async () => {
    const el = await createElement({
      elementId: 'dd2',
      kind: 'entity',
      items: ['alpha', 'beta'],
    });
    const received: CustomEvent[] = [];
    el.addEventListener('input-update', (e) => received.push(e as CustomEvent));

    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    const firstItem = el.shadowRoot!.querySelector(
      '.dropdown-item'
    ) as HTMLDivElement;
    firstItem.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));

    expect(received).toHaveLength(1);
    expect(received[0]!.detail.value).toBe('alpha');
    expect(received[0]!.detail.id).toBe('dd2');
  });

  it('closes dropdown after item is selected', async () => {
    const el = await createElement({items: ['x', 'y']});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    const firstItem = el.shadowRoot!.querySelector(
      '.dropdown-item'
    ) as HTMLDivElement;
    firstItem.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
    await el.updateComplete;

    const menu = el.shadowRoot!.querySelector('.dropdown-menu');
    expect(menu).toBeNull();
  });

  it('shows all items when disabledFilter=true regardless of input', async () => {
    const el = await createElement({
      items: ['cat', 'dog', 'fish'],
      disabledFilter: true,
    });
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    input.value = 'cat';
    input.dispatchEvent(new Event('input'));
    await el.updateComplete;

    const dropItems = el.shadowRoot!.querySelectorAll('.dropdown-item');
    expect(dropItems.length).toBe(3); // all items despite filter
  });

  it('updates value property after item selection', async () => {
    const el = await createElement({items: ['selected-value']});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    const item = el.shadowRoot!.querySelector(
      '.dropdown-item'
    ) as HTMLDivElement;
    item.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));

    expect(el.value).toBe('selected-value');
  });

  it('disables the input when disabled=true', async () => {
    const el = await createElement({disabled: true, items: []});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it('_itemMatchesQuery returns true for non-string items', async () => {
    const el = await createElement({items: [{id: 1}, {id: 2}]});
    const input = el.shadowRoot!.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;

    // Non-string items always pass filter — all should render
    const dropItems = el.shadowRoot!.querySelectorAll('.dropdown-item');
    expect(dropItems.length).toBe(2);
  });
});

const HA_LAMP = {entity_id: 'light.lamp', attributes: {friendly_name: 'Lamp'}};

async function mountTag(
  tag: string,
  props: Record<string, unknown>
): Promise<any> {
  const el = document.createElement(tag) as any;
  Object.assign(el, props);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

const menuOf = (el: any): HTMLElement | null =>
  el.shadowRoot.querySelector('.dropdown-menu');
const inputOf = (el: any): HTMLInputElement =>
  el.shadowRoot.querySelector('input');
const clearOf = (el: any): HTMLElement | null =>
  el.shadowRoot.querySelector('.clear-item');

describe('the dropdown menu', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
    for (const key of [
      'showPopover',
      'matches',
      'getBoundingClientRect',
    ] as const)
      Reflect.deleteProperty(HTMLDivElement.prototype, key);
  });

  it.each([
    ['sf-editor-dropdown', {items: ['a', 'b']}],
    ['sf-editor-dropdown-entity', {items: [HA_LAMP]}],
    ['sf-editor-dropdown-icon', {}],
    ['sf-editor-multi-entity', {items: [HA_LAMP]}],
  ])(
    '%s opens again on a click after a choice, the field having kept the focus',
    async (tag, props) => {
      const el = await mountTag(tag, props);
      inputOf(el).dispatchEvent(new FocusEvent('focus'));
      await el.updateComplete;
      el.shadowRoot
        .querySelector('.dropdown-item')
        .dispatchEvent(new MouseEvent('mousedown'));
      await el.updateComplete;
      expect(menuOf(el)).toBeNull();
      inputOf(el).click();
      await el.updateComplete;
      expect(menuOf(el)).not.toBeNull();
    }
  );

  it('stays closed on the click of a disabled field', async () => {
    const el = await mountTag('sf-editor-dropdown', {
      items: ['a'],
      disabled: true,
    });
    inputOf(el).dispatchEvent(new MouseEvent('click'));
    await el.updateComplete;
    expect(menuOf(el)).toBeNull();
  });

  it('is not closed by the blur that came before it opened again', async () => {
    vi.useFakeTimers();
    const el = await mountTag('sf-editor-dropdown', {items: ['a']});
    inputOf(el).dispatchEvent(new FocusEvent('focus'));
    inputOf(el).dispatchEvent(new FocusEvent('blur'));
    inputOf(el).dispatchEvent(new FocusEvent('focus'));
    vi.advanceTimersByTime(200);
    await el.updateComplete;
    expect(menuOf(el)).not.toBeNull();
  });

  it.each([
    ['sf-editor-dropdown', {items: ['a', 'b'], value: 'a'}],
    ['sf-editor-dropdown-entity', {items: [HA_LAMP], value: 'light.lamp'}],
    ['sf-editor-dropdown-icon', {value: 'mdi:home'}],
  ])('%s clears its value from the menu', async (tag, props) => {
    const el = await mountTag(tag, props);
    const sent: unknown[] = [];
    el.addEventListener('input-update', (e: CustomEvent) =>
      sent.push(e.detail.value)
    );
    inputOf(el).click();
    await el.updateComplete;
    expect(clearOf(el)!.textContent).toBe('Clear');
    clearOf(el)!.dispatchEvent(new MouseEvent('mousedown'));
    await el.updateComplete;
    expect(sent).toEqual(['']);
    expect(inputOf(el).value).toBe('');
    expect(menuOf(el)).toBeNull();
  });

  it('offers nothing to clear without a value, on a required field, or while typing', async () => {
    for (const props of [{value: ''}, {value: 'a', required: true}]) {
      const el = await mountTag('sf-editor-dropdown', {items: ['a'], ...props});
      inputOf(el).click();
      await el.updateComplete;
      expect(menuOf(el)).not.toBeNull();
      expect(clearOf(el)).toBeNull();
    }
    const el = await mountTag('sf-editor-dropdown', {items: ['a'], value: 'a'});
    inputOf(el).click();
    inputOf(el).value = 'a';
    inputOf(el).dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect(clearOf(el)).toBeNull();
  });

  /** happy-dom has no popover and no layout: both are given here. */
  function layout(field: {top: number}): {shown: number} {
    const calls = {shown: 0};
    let open = false;
    Object.assign(HTMLDivElement.prototype, {
      showPopover() {
        calls.shown++;
        open = true;
      },
      matches(selector: string) {
        return selector === ':popover-open'
          ? open
          : Element.prototype.matches.call(this, selector);
      },
      getBoundingClientRect: () => ({
        left: 30,
        width: 200,
        top: field.top,
        bottom: field.top + 40,
      }),
    });
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(600);
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(500);
    return calls;
  }

  it('is drawn in the top layer, under the field, and follows it on scroll', async () => {
    const field = {top: 100};
    const calls = layout(field);
    const el = await mountTag('sf-editor-dropdown', {items: ['a']});
    inputOf(el).click();
    await el.updateComplete;
    const menu = menuOf(el)!;
    expect(menu.getAttribute('popover')).toBe('manual');
    expect(calls.shown).toBe(1);
    expect([
      menu.style.left,
      menu.style.width,
      menu.style.top,
      menu.style.maxHeight,
    ]).toEqual(['30px', '200px', '144px', '240px']);
    field.top = 60;
    document.body.dispatchEvent(new Event('scroll'));
    expect(menu.style.top).toBe('104px');
    expect(calls.shown).toBe(1);
  });

  it('opens above a field at the bottom of the window', async () => {
    layout({top: 540});
    const el = await mountTag('sf-editor-dropdown', {items: ['a']});
    inputOf(el).click();
    await el.updateComplete;
    expect([menuOf(el)!.style.top, menuOf(el)!.style.bottom]).toEqual([
      'auto',
      '64px',
    ]);
  });

  it('stops following the page once closed or removed', async () => {
    const off = vi.spyOn(window, 'removeEventListener');
    const el = await mountTag('sf-editor-dropdown', {items: ['a']});
    inputOf(el).click();
    await el.updateComplete;
    off.mockClear();
    el.remove();
    expect(off.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(['scroll', 'resize'])
    );
  });
});
