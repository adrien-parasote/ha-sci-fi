// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/components/buttons/sf-button-card.js';

import {SciFiCardButton} from '../../../src/components/buttons/sf-button-card.js';
import {setLocale} from '../../../src/locales/localization.js';
import {press} from '../../helpers/keyboard.js';

describe('sf-button-card', () => {
  afterEach(async () => {
    document.body.replaceChildren();
    await setLocale('en');
  });

  it('renders standard card button with title and text', async () => {
    const el = document.createElement('sf-button-card') as SciFiCardButton;
    el.title = 'Title text';
    el.text = 'Body text';
    el.icon = 'mdi:lightbulb';
    document.body.appendChild(el);
    await el.updateComplete;

    const label = el.shadowRoot!.querySelector('.label')!;
    expect(label).to.exist;
    expect(label.textContent).to.include('Title text');
    expect(label.textContent).to.include('Body text');
  });

  it('renders title-less (no-title) style', async () => {
    const el = document.createElement('sf-button-card') as SciFiCardButton;
    el.noTitle = true;
    el.text = 'Alone text';
    document.body.appendChild(el);
    await el.updateComplete;

    const label = el.shadowRoot!.querySelector('.label')!;
    expect(label.classList.contains('label-alone')).to.be.true;
    expect(label.textContent).to.equal('Alone text');
  });

  async function mount(
    props: Partial<SciFiCardButton> = {}
  ): Promise<{el: SciFiCardButton; btn: HTMLButtonElement}> {
    const el = document.createElement('sf-button-card') as SciFiCardButton;
    Object.assign(el, {title: 'Eco', text: 'On', icon: 'mdi:leaf'}, props);
    document.body.appendChild(el);
    await el.updateComplete;
    return {el, btn: el.shadowRoot!.querySelector('.btn') as HTMLButtonElement};
  }
  const names = (btn: Element) => [
    btn.getAttribute('aria-label'),
    btn.getAttribute('title'),
  ];

  it('is a native button, activated once by a click, Enter or Space', async () => {
    const {el, btn} = await mount();
    const handler = vi.fn();
    el.addEventListener('button-click', handler);
    expect(btn.localName).to.equal('button');
    expect(btn.getAttribute('type')).to.equal('button');
    btn.click();
    btn.focus();
    await press('Enter');
    await press(' ');
    expect(
      handler.mock.calls.map(([e]) => (e as CustomEvent).detail)
    ).to.deep.equal([{element: el}, {element: el}, {element: el}]);
    expect(SciFiCardButton.shadowRootOptions.delegatesFocus).to.be.true;
  });

  it('holds only what a button may hold, with or without its title', async () => {
    for (const noTitle of [false, true]) {
      const {btn} = await mount({noTitle});
      expect(btn.querySelector('.label')!.localName).to.equal('span');
      expect(btn.querySelector('div')).to.be.null;
    }
  });

  it('is named by its content without a label, by its label joined with its text with one', async () => {
    const {el, btn} = await mount();
    expect(names(btn)).to.deep.equal([null, null]);
    expect(btn.querySelector('sf-icon')!.getAttribute('aria-hidden')).to.equal(
      'true'
    );

    el.label = 'Child lock';
    await el.updateComplete;
    expect(names(btn)).to.deep.equal(['Child lock: On', 'Child lock']);
    expect(btn.textContent).not.to.include('Child lock');

    el.text = '';
    await el.updateComplete;
    expect(names(btn)).to.deep.equal(['Child lock', 'Child lock']);
  });

  it('joins its label with its text the French way in French', async () => {
    await setLocale('fr');
    const {btn} = await mount({label: 'Sécurité enfant'});
    expect(names(btn)).to.deep.equal([
      'Sécurité enfant : On',
      'Sécurité enfant',
    ]);
  });

  it('is natively disabled, and says nothing even when called from code', async () => {
    const {el, btn} = await mount({disabled: true});
    const handler = vi.fn();
    el.addEventListener('button-click', handler);
    expect(btn.disabled).to.be.true;
    el.clickBtn(new Event('click'));
    expect(handler).not.toHaveBeenCalled();
  });
});
