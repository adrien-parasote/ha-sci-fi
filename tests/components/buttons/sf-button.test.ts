// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/components/buttons/sf-button.js';

import {SciFiButton} from '../../../src/components/buttons/sf-button.js';
import {focused, press} from '../../helpers/keyboard.js';

describe('sf-button', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('renders gracefully', async () => {
    const el = document.createElement('sf-button') as SciFiButton;
    el.icon = 'mdi:home';
    document.body.appendChild(el);
    await el.updateComplete;

    const btn = el.shadowRoot!.querySelector('.btn')!;
    expect(btn).to.exist;
    expect(btn.classList.contains('btn-border')).to.be.false;
    expect(btn.classList.contains('btn-rounded')).to.be.false;
  });

  it('handles has-border and rounded attributes', async () => {
    const el = document.createElement('sf-button') as SciFiButton;
    el.hasBorder = true;
    el.rounded = true;
    document.body.appendChild(el);
    await el.updateComplete;

    const btn = el.shadowRoot!.querySelector('.btn')!;
    expect(btn.classList.contains('btn-border')).to.be.true;
    expect(btn.classList.contains('btn-rounded')).to.be.true;
  });

  it('triggers clickBtn and dispatches event when clicked', async () => {
    const el = document.createElement('sf-button') as SciFiButton;
    const handler = vi.fn();
    el.addEventListener('button-click', handler);
    document.body.appendChild(el);
    await el.updateComplete;

    const btn = el.shadowRoot!.querySelector('.btn') as HTMLElement;
    btn.click();

    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0]![0]!.detail.element).to.equal(el);
  });

  it('does not dispatch event when disabled', async () => {
    const el = document.createElement('sf-button') as SciFiButton;
    el.disabled = true;
    const handler = vi.fn();
    el.addEventListener('button-click', handler);
    document.body.appendChild(el);
    await el.updateComplete;

    const btn = el.shadowRoot!.querySelector('.btn') as HTMLElement;
    btn.click();

    expect(handler).not.toHaveBeenCalled();
  });

  async function mount(
    props: Partial<SciFiButton> = {}
  ): Promise<{el: SciFiButton; btn: HTMLButtonElement}> {
    const el = document.createElement('sf-button') as SciFiButton;
    Object.assign(el, props);
    document.body.appendChild(el);
    await el.updateComplete;
    return {el, btn: el.shadowRoot!.querySelector('.btn') as HTMLButtonElement};
  }

  it('is a native button, activated once by a click, Enter or Space', async () => {
    const {el, btn} = await mount();
    const handler = vi.fn();
    document.body.addEventListener('button-click', handler);
    expect(btn.localName).to.equal('button');
    expect(btn.getAttribute('type')).to.equal('button');
    expect(btn.querySelector('div')).to.be.null;

    btn.click();
    btn.focus();
    await press('Enter');
    await press(' ');
    document.body.removeEventListener('button-click', handler);
    expect(
      handler.mock.calls.map(([e]) => (e as CustomEvent).detail)
    ).to.deep.equal([{element: el}, {element: el}, {element: el}]);
    expect(focused()).to.equal(btn);
  });

  it('hands the focus given to the host to its inner button', () => {
    expect(SciFiButton.shadowRootOptions).to.include({
      mode: 'open',
      delegatesFocus: true,
    });
  });

  it('is named and explained by its label, and by nothing without one', async () => {
    const {el, btn} = await mount({label: 'Next'});
    expect([
      btn.getAttribute('aria-label'),
      btn.getAttribute('title'),
    ]).to.deep.equal(['Next', 'Next']);
    expect(btn.querySelector('sf-icon')!.getAttribute('aria-hidden')).to.equal(
      'true'
    );

    el.label = '';
    await el.updateComplete;
    expect(btn.hasAttribute('aria-label')).to.be.false;
    expect(btn.hasAttribute('title')).to.be.false;
  });

  it('is marked as the current one only when it is', async () => {
    const {el, btn} = await mount({current: true});
    expect(btn.getAttribute('aria-current')).to.equal('true');
    el.current = false;
    await el.updateComplete;
    expect(btn.hasAttribute('aria-current')).to.be.false;
  });

  it('is natively disabled, and says nothing even when called from code', async () => {
    const {el, btn} = await mount({disabled: true});
    const handler = vi.fn();
    el.addEventListener('button-click', handler);
    expect(btn.disabled).to.be.true;
    el.clickBtn(new Event('click'));
    expect(handler).not.toHaveBeenCalled();
    el.disabled = false;
    await el.updateComplete;
    expect(btn.disabled).to.be.false;
  });
});
