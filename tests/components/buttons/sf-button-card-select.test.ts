// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/components/buttons/sf-button-card-select.js';

import {SciFiCardSelectButton} from '../../../src/components/buttons/sf-button-card-select.js';
import {
  focused,
  keyDown,
  keyUp,
  press,
  settle,
} from '../../helpers/keyboard.js';
import {flattenStyles, foldCss} from '../../styles/css-equivalence.js';

describe('sf-button-card-select', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('renders dropdown items and handles selection', async () => {
    const el = document.createElement(
      'sf-button-card-select'
    ) as SciFiCardSelectButton;
    el.title = 'Mode';
    el.text = 'Heat';
    el.items = [
      {id: 'heat', text: 'Heating', icon: 'mdi:fire', color: '#ff0000'},
      {id: 'off', text: 'Off', icon: 'mdi:power', color: '#888888'},
    ];

    const handler = vi.fn();
    el.addEventListener('button-select', handler);

    document.body.appendChild(el);
    await el.updateComplete;

    // Click button to toggle dropdown items display list (removes hide class)
    const btn = el.shadowRoot!.querySelector('.btn') as HTMLElement;
    btn.click();
    await el.updateComplete;

    const dropdown = el.shadowRoot!.querySelector('.items')!;
    expect(dropdown.classList.contains('hide')).to.be.false;

    const itemEls = el.shadowRoot!.querySelectorAll('.items .item');
    expect(itemEls.length).to.equal(2);

    // Select first item
    (itemEls[0] as HTMLElement).click();
    await el.updateComplete;

    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0]![0]!.detail).to.deep.equal({
      id: 'heat',
      text: 'Heating',
      icon: 'mdi:fire',
      color: '#ff0000',
    });
    expect(dropdown.classList.contains('hide')).to.be.true; // Toggled back to hidden
  });

  it('a list placed above ends where its button starts', async () => {
    const el = document.createElement(
      'sf-button-card-select'
    ) as SciFiCardSelectButton;
    el.position = 'above';
    document.body.appendChild(el);
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector('.items')!.classList).toContain(
      'above'
    );
    const rules = foldCss(flattenStyles(SciFiCardSelectButton.styles));
    expect(rules['.items.above']).toMatchObject({
      bottom: '100%',
      right: '0',
      transform: 'none',
    });
  });

  it('handles items without color and clickBtn without event', async () => {
    const el = document.createElement(
      'sf-button-card-select'
    ) as SciFiCardSelectButton;
    el.title = 'Mode';
    el.text = 'Cool';
    el.items = [{id: 'cool', text: 'Cooling', icon: 'mdi:snowflake'}];

    document.body.appendChild(el);
    await el.updateComplete;

    // Call clickBtn without event argument
    el.clickBtn();
    await el.updateComplete;

    const dropdown = el.shadowRoot!.querySelector('.items')!;
    expect(dropdown.classList.contains('hide')).to.be.false;

    const itemEls = el.shadowRoot!.querySelectorAll('.items .item');
    expect(itemEls.length).to.equal(1);

    const itemEl = itemEls[0] as HTMLElement;
    expect(itemEl.style.color).to.equal('var(--sf-text-secondary)');
  });

  const MODES = [
    {id: 'heat', text: 'Heating', icon: 'mdi:fire'},
    {id: 'cool', text: 'Cooling', icon: 'mdi:snowflake'},
    {id: 'auto', text: 'Auto', icon: 'mdi:refresh-auto'},
  ];

  /** The list button in a parent that hears its keys and its choices. */
  async function mount(props: Partial<SciFiCardSelectButton> = {}) {
    const parent = document.createElement('div');
    const el = document.createElement(
      'sf-button-card-select'
    ) as SciFiCardSelectButton;
    Object.assign(el, {title: 'Mode', text: 'Heat', items: MODES}, props);
    parent.append(el);
    document.body.append(parent);
    await el.updateComplete;
    const heard: string[] = [];
    parent.addEventListener('keydown', (e) => heard.push(e.key));
    const chosen: string[] = [];
    parent.addEventListener('button-select', (e) =>
      chosen.push((e as CustomEvent).detail.id)
    );
    const btn = el.shadowRoot!.querySelector('.btn') as HTMLButtonElement;
    const list = el.shadowRoot!.querySelector('.items')!;
    const item = (rank: number) =>
      el.shadowRoot!.querySelectorAll('.item')[rank - 1] as HTMLButtonElement;
    const isOpen = () => {
      const drawn = !list.classList.contains('hide');
      expect(
        btn.getAttribute('aria-expanded'),
        'the button announces what is drawn'
      ).to.equal(String(drawn));
      return drawn;
    };
    const open = async () => {
      btn.focus();
      await press('Enter');
      expect(isOpen()).to.be.true;
      expect(focused()).to.equal(item(1));
    };
    return {el, btn, list, item, isOpen, open, heard, chosen};
  }

  it('is a native button that announces a menu, whose items are native buttons out of the Tab order', async () => {
    const {btn, list, item, isOpen} = await mount();
    expect(btn.localName).to.equal('button');
    expect(btn.getAttribute('type')).to.equal('button');
    expect(btn.getAttribute('aria-haspopup')).to.equal('menu');
    expect(isOpen()).to.be.false;
    expect(list.getAttribute('role')).to.equal('menu');
    for (const rank of [1, 2, 3]) {
      expect(item(rank).localName).to.equal('button');
      expect(item(rank).getAttribute('type')).to.equal('button');
      expect(item(rank).getAttribute('role')).to.equal('menuitem');
      expect(item(rank).getAttribute('tabindex')).to.equal('-1');
      expect(item(rank).querySelector('div')).to.be.null;
    }
    expect(btn.querySelector('div')).to.be.null;
    expect(item(2).textContent.trim()).to.equal('Cooling');
    expect(SciFiCardSelectButton.shadowRootOptions.delegatesFocus).to.be.true;
  });

  it('names its list by its label, else its title, else its text', async () => {
    const named = async (props: Partial<SciFiCardSelectButton>) =>
      (await mount(props)).list.getAttribute('aria-label');
    expect(await named({label: 'Heating mode'})).to.equal('Heating mode');
    expect(await named({})).to.equal('Mode');
    expect(await named({title: ''})).to.equal('Heat');
  });

  it('gives the focus to the first item at each opening, without scrolling after a pointer', async () => {
    const {btn, item, isOpen} = await mount();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    btn.dispatchEvent(
      new MouseEvent('click', {
        detail: 1,
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
    await settle();
    expect(isOpen()).to.be.true;
    expect(focused()).to.equal(item(1));
    expect(focus.mock.lastCall).to.deep.equal([{preventScroll: true}]);

    btn.dispatchEvent(
      new MouseEvent('click', {
        detail: 1,
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
    await settle();
    expect(isOpen()).to.be.false;

    btn.focus();
    await press(' ');
    expect(focused()).to.equal(item(1));
    expect(focus.mock.lastCall?.[0]?.preventScroll ?? false).to.be.false;
    focus.mockRestore();
  });

  it('moves in the open list with the arrows, Home and End, going round at both ends', async () => {
    const {item, open} = await mount();
    await open();
    for (const [key, rank] of [
      ['ArrowUp', 3],
      ['ArrowDown', 1],
      ['ArrowDown', 2],
      ['ArrowUp', 1],
      ['End', 3],
      ['Home', 1],
    ] as const) {
      const event = await keyDown(key);
      expect(event.defaultPrevented, key).to.be.true;
      await keyUp(key);
      expect(focused(), key).to.equal(item(rank));
    }
  });

  it('closes on Tab and Shift+Tab without choosing, and lets the browser move on from the button', async () => {
    const {btn, isOpen, open, chosen} = await mount();
    for (const shift of [false, true]) {
      await open();
      const event = await keyDown('Tab', {shift});
      expect(event.defaultPrevented).to.be.false;
      expect(isOpen()).to.be.false;
      expect(focused()).to.equal(btn);
    }
    expect(chosen).to.deep.equal([]);
  });

  it('leaves alone the keys it has no use for', async () => {
    const {btn, item, isOpen, open} = await mount();
    btn.focus();
    expect((await keyDown('ArrowDown')).defaultPrevented).to.be.false;
    expect(isOpen()).to.be.false;
    await open();
    expect((await keyDown('c')).defaultPrevented).to.be.false;
    expect(isOpen()).to.be.true;
    expect(focused()).to.equal(item(1));
  });

  it('handles the arrow down and Escape from the button of an open list', async () => {
    const {btn, item, isOpen, open} = await mount();
    await open();
    btn.focus();
    await press('ArrowDown');
    expect(focused()).to.equal(item(1));
    btn.focus();
    await press('Escape');
    expect(isOpen()).to.be.false;
    expect(focused()).to.equal(btn);
  });

  it('keeps the keys it handles from the parent, and leaves it Escape when closed', async () => {
    const {btn, item, isOpen, open, heard, chosen} = await mount();
    await open();
    await press('Escape');
    expect(isOpen()).to.be.false;
    expect(focused()).to.equal(btn);
    expect(heard).not.to.include('Escape');
    await press('Escape');
    expect(heard.filter((key) => key === 'Escape')).to.have.length(1);

    await open();
    await press('ArrowDown');
    expect(focused()).to.equal(item(2));
    const space = await keyDown(' ');
    await keyUp(' ');
    expect(space.defaultPrevented).to.be.true;
    expect(chosen).to.deep.equal(['cool']);
    expect(isOpen()).to.be.false;
    expect(focused()).to.equal(btn);
    expect(heard).not.to.include.members(['ArrowDown']);
    expect(heard).not.to.include.members([' ']);
  });

  it('is already closed, its button focused, when the choice is told', async () => {
    const {el, btn, item, isOpen, open} = await mount();
    await open();
    let seen: unknown[] = [];
    el.addEventListener('button-select', (e) => {
      seen = [focused(), (e as CustomEvent).detail, e.bubbles, e.composed];
    });
    item(3).click();
    expect(seen).to.deep.equal([btn, MODES[2], true, true]);
    await settle();
    expect(isOpen()).to.be.false;
  });

  it('opens an empty list with the focus kept on the button', async () => {
    const {btn, isOpen} = await mount({items: []});
    btn.focus();
    await press('Enter');
    expect(isOpen()).to.be.true;
    expect(focused()).to.equal(btn);
  });

  it('closes when it becomes disabled, and opens no more', async () => {
    const {el, btn, isOpen, open} = await mount();
    await open();
    el.disabled = true;
    await settle();
    expect(btn.disabled).to.be.true;
    expect(isOpen()).to.be.false;
    el.clickBtn();
    await settle();
    expect(isOpen()).to.be.false;
    el.disabled = false;
    await settle();
    expect(isOpen()).to.be.false;
  });

  it('stays open when the person clicks elsewhere', async () => {
    const {isOpen, open} = await mount();
    await open();
    document.body.click();
    await settle();
    expect(isOpen()).to.be.true;
  });

  it('counts a held key once: Enter opens, or chooses, and Escape closes', async () => {
    const {btn, item, isOpen, open, heard, chosen} = await mount();
    btn.focus();
    await press('Enter', 3);
    expect(isOpen()).to.be.true;
    expect(focused()).to.equal(item(1));
    expect(chosen).to.deep.equal([]);
    await press('Escape');

    for (const key of ['Enter', ' ']) {
      chosen.length = 0;
      await open();
      await keyDown(key);
      for (let i = 0; i < 3; i++) {
        const repeated = await keyDown(key, {repeat: true});
        expect(repeated.defaultPrevented, `held « ${key} »`).to.be.true;
        expect(isOpen(), `held « ${key} »`).to.be.false;
      }
      await keyUp(key);
      expect(isOpen(), `released « ${key} »`).to.be.false;
      expect(chosen, `held « ${key} »`).to.deep.equal(['heat']);
    }

    await open();
    await press('Escape', 3);
    expect(isOpen()).to.be.false;
    expect(heard).to.deep.equal([]);
  });

  it('keeps moving while an arrow is held', async () => {
    const {item, open} = await mount();
    await open();
    await keyDown('ArrowDown');
    for (const rank of [3, 1, 2]) {
      await keyDown('ArrowDown', {repeat: true});
      expect(focused()).to.equal(item(rank));
    }
  });

  it('stays open on the same choices drawn anew', async () => {
    const {el, item, isOpen, open, chosen} = await mount();
    await open();
    await press('ArrowDown');
    el.items = MODES.map((mode) => ({...mode, text: `${mode.text} mode`}));
    await settle();
    expect(item(2).textContent.trim()).to.equal('Cooling mode');
    expect(isOpen()).to.be.true;
    expect(focused()).to.equal(item(2));
    expect(chosen).to.deep.equal([]);
  });

  it.each([
    [
      'another choice at the focused rank',
      [MODES[0]!, {id: 'dry', text: 'Dry', icon: 'mdi:water'}, MODES[2]!],
    ],
    ['fewer choices', [MODES[0]!]],
    ['the same choices in another order', [MODES[1]!, MODES[0]!, MODES[2]!]],
  ])(
    'closes on %s, and gives the focus back to the button',
    async (_label, items) => {
      const {el, btn, isOpen, open, chosen} = await mount();
      await open();
      await press('ArrowDown');
      el.items = items;
      await settle();
      expect(isOpen()).to.be.false;
      expect(focused()).to.equal(btn);
      expect(chosen).to.deep.equal([]);
    }
  );

  it('closes on other choices without taking the focus from a field outside', async () => {
    const {el, isOpen, open} = await mount();
    const field = document.createElement('input');
    document.body.append(field);
    await open();
    field.focus();
    el.items = [MODES[0]!];
    await settle();
    expect(isOpen()).to.be.false;
    expect(focused()).to.equal(field);
  });

  it('opens on choices replaced in the same update', async () => {
    const {el, item, isOpen} = await mount();
    el.clickBtn();
    el.items = [MODES[2]!, MODES[0]!];
    await settle();
    expect(isOpen()).to.be.true;
    expect(focused()).to.equal(item(1));
    expect(item(1).textContent.trim()).to.equal('Auto');
  });

  it('gives the focus back without scrolling after a choice made with a pointer, not with a key', async () => {
    const {btn, item, open, chosen} = await mount();
    await open();
    const focus = vi.spyOn(btn, 'focus');
    item(2).dispatchEvent(
      new MouseEvent('click', {
        detail: 1,
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
    expect(focus.mock.calls).to.deep.equal([[{preventScroll: true}]]);
    await settle();

    await open();
    focus.mockClear();
    await press('Enter');
    expect(focus.mock.calls).to.deep.equal([[{preventScroll: false}]]);
    expect(chosen).to.deep.equal(['cool', 'heat']);
  });
});
