// @vitest-environment happy-dom
import {nothing, render} from 'lit';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {type NavHexa, renderNavHexa} from '../../src/components/nav-hexa.js';
import {press} from '../helpers/keyboard.js';

function draw(props: Partial<NavHexa> = {}): HTMLButtonElement {
  const hexa = {
    className: 'floor-hexa',
    name: 'Ground',
    icon: 'mdi:home',
    isSelected: false,
    isActive: false,
    onSelect: vi.fn(),
    ...props,
  };
  render(renderNavHexa(hexa), document.body);
  return document.body.querySelector('button')!;
}

afterEach(() => {
  render(nothing, document.body);
});

describe('a hexagon of the floor navigation', () => {
  it('is a bare native button, with the class and the name it is given', () => {
    const button = draw();
    expect([...button.classList]).toEqual(['floor-hexa', 'bare']);
    expect(
      ['type', 'aria-label', 'title'].map((name) => button.getAttribute(name))
    ).toEqual(['button', 'Ground', 'Ground']);
    expect(button.querySelector('sf-icon')).toMatchObject({icon: 'mdi:home'});
  });

  it.each([
    [{isSelected: true, isActive: false}, ['true', 'true', 'false']],
    [{isSelected: false, isActive: true}, [null, 'false', 'true']],
  ])('tells its state: %o', (state, told) => {
    const button = draw(state);
    expect(
      ['aria-current', 'data-selected', 'data-active'].map((name) =>
        button.getAttribute(name)
      )
    ).toEqual(told);
  });

  it('selects once per click, and once for a held Enter', async () => {
    const onSelect = vi.fn();
    const button = draw({onSelect});
    button.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    button.focus();
    await press('Enter', 3);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });
});
