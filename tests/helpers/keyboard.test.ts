// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import {
  focused,
  keyDown,
  keyUp,
  press,
  tab,
  tabStops,
  tabTo,
} from './keyboard.js';

function draw(html: string): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = html;
  document.body.append(root);
  return root;
}

function clicksOn(element: Element): () => number {
  const spy = vi.fn();
  element.addEventListener('click', spy);
  return () => spy.mock.calls.length;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('keyboard helper', () => {
  it('never clicks what a browser would not', async () => {
    const root = draw(
      '<div tabindex="0"></div><button></button><button disabled></button>'
    );
    const [div, button, disabled] = [...root.children] as HTMLElement[];
    const counts = [div!, button!, disabled!].map(clicksOn);
    div!.focus();
    await press('Enter');
    await press(' ');
    button!.focus();
    await press('a');
    (disabled as HTMLButtonElement).disabled = false;
    disabled!.focus();
    (disabled as HTMLButtonElement).disabled = true;
    await press('Enter');
    expect(counts.map((count) => count())).toEqual([0, 0, 0]);
  });

  it('clicks a plain button once per keydown of a held Enter, and once when a held Space is released', async () => {
    const button = draw('<button></button>').firstElementChild as HTMLElement;
    const count = clicksOn(button);
    button.focus();
    await press('Enter', 3);
    expect(count()).toBe(4);
    await keyDown(' ');
    await keyDown(' ', {repeat: true});
    expect(count()).toBe(4);
    await keyUp(' ');
    expect(count()).toBe(5);
  });

  it('does not click a button whose key was prevented', async () => {
    const button = draw('<button></button>').firstElementChild as HTMLElement;
    const count = clicksOn(button);
    button.addEventListener('keydown', (e) => e.preventDefault());
    button.focus();
    await press('Enter');
    await press(' ');
    expect(count()).toBe(0);
  });

  it('does not click the button that takes the focus between the press and the release of Space', async () => {
    const [item, opener] = [
      ...draw('<button></button><button></button>').children,
    ] as HTMLElement[];
    const count = clicksOn(opener!);
    item!.addEventListener('keydown', () => opener!.focus());
    item!.focus();
    await press(' ');
    expect(focused()).toBe(opener);
    expect(count()).toBe(0);
  });

  it('walks the enabled buttons in the drawn order, shadow roots included', async () => {
    const root = draw(
      '<button>one</button><div></div><button tabindex="-1">out</button><button disabled>off</button><button aria-label="four">x</button>'
    );
    root.children[1]!.attachShadow({mode: 'open'}).innerHTML =
      '<span><button>two</button></span>';
    const two = root.children[1]!.shadowRoot!.querySelector('button');
    expect(tabStops(root)).toEqual([root.children[0], two, root.children[4]]);
    expect(await tabTo(root, 'four')).toBe(root.children[4]);
    expect(await tab(root, {shift: true})).toBe(two);
    await expect(tabTo(root, 'off')).rejects.toThrow(
      '« one », « two », « four »'
    );
  });
});
