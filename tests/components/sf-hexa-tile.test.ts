// @vitest-environment happy-dom
import { expect, describe, it, afterEach } from 'vitest';
import '../../src/components/sf-hexa-tile.js';
import type { SciFiHexaTile } from '../../src/components/sf-hexa-tile.js';

describe('sf-hexa-tile', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('renders inactive tile by default', async () => {
    const el = document.createElement('sf-hexa-tile') as SciFiHexaTile;
    document.body.appendChild(el);
    await el.updateComplete;

    const path = el.shadowRoot!.querySelector('.background')!;
    expect(path).to.exist;
    expect(el.shadowRoot!.querySelector('.border')).to.be.null;
  });

  it('renders active tile with border when active-tile attribute is set', async () => {
    const el = document.createElement('sf-hexa-tile') as SciFiHexaTile;
    el.activeTile = true;
    el.state = 'on';
    document.body.appendChild(el);
    await el.updateComplete;

    const border = el.shadowRoot!.querySelector('.border')!;
    expect(border).to.exist;
    expect(el.shadowRoot!.querySelector('.item-content')).to.exist;
    expect(el.shadowRoot!.querySelector('.item-on')).to.exist;
  });

  it('handles off and error states correctly', async () => {
    const el = document.createElement('sf-hexa-tile') as SciFiHexaTile;
    el.activeTile = true;
    el.state = 'error';
    document.body.appendChild(el);
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector('.item-error')).to.exist;

    el.state = 'off';
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.item-off')).to.exist;
  });
});
