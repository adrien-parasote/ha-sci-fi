// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../src/components/sf-hexa-row.js';

import type {HexaCell, SciFiHexaRow} from '../../src/components/sf-hexa-row.js';
import {focused, press, tab} from '../helpers/keyboard.js';

describe('sf-hexa-row', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('renders list of tiles from cells property and dispatches selection event', async () => {
    const el = document.createElement('sf-hexa-row') as SciFiHexaRow;
    el.cells = [
      {
        id: 'area_1',
        name: 'Living room',
        state: 'on',
        selected: true,
        active: 'on',
        icon: 'mdi:sofa',
      },
      {
        id: 'area_2',
        name: 'Bedroom',
        state: 'off',
        selected: false,
        active: 'off',
        icon: 'mdi:bed',
      },
    ];

    const handler = vi.fn();
    el.addEventListener('cell-selected', handler);

    document.body.appendChild(el);
    await el.updateComplete;

    const tiles = el.shadowRoot!.querySelectorAll('sf-hexa-tile');
    expect(tiles.length).to.equal(2);
    expect(tiles[0]!.classList.contains('selected')).to.be.true;
    expect(tiles[1]!.classList.contains('selected')).to.be.false;

    // Verify cell.active state sets proper classes on item-icon
    expect(tiles[0]!.querySelector('.item-icon')!.classList.contains('on')).to
      .be.true;
    expect(tiles[1]!.querySelector('.item-icon')!.classList.contains('off')).to
      .be.true;

    // Click second cell
    (tiles[1]! as HTMLElement).click();

    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0]![0]!.detail.cell).to.deep.equal({
      id: 'area_2',
      name: 'Bedroom',
      state: 'off',
      selected: false,
      active: 'off',
      icon: 'mdi:bed',
    });
  });

  const CELLS: HexaCell[] = [
    {
      id: 'ground',
      name: 'Ground',
      state: 'on',
      selected: true,
      active: 'on',
      icon: 'mdi:home',
    },
    {
      id: 'up',
      name: 'Up',
      state: 'off',
      selected: false,
      active: 'off',
      icon: 'mdi:home',
    },
  ];

  it('draws one named native button per cell, the selected one marked as current', async () => {
    const el = document.createElement('sf-hexa-row') as SciFiHexaRow;
    el.cells = CELLS;
    document.body.appendChild(el);
    await el.updateComplete;

    const buttons = [...el.shadowRoot!.querySelectorAll('button.cell')];
    expect(
      buttons.map((b) => [
        b.getAttribute('type'),
        b.getAttribute('aria-label'),
        b.getAttribute('title'),
        b.getAttribute('aria-current'),
      ])
    ).to.deep.equal([
      ['button', 'Ground', 'Ground', 'true'],
      ['button', 'Up', 'Up', null],
    ]);
    for (const button of buttons) {
      expect(button.querySelectorAll('sf-hexa-tile')).to.have.length(1);
      expect(button.querySelector('div')).to.be.null;
      expect(
        button.querySelector('sf-icon')!.getAttribute('aria-hidden')
      ).to.equal('true');
    }
  });

  it('tells the cell once per Enter, Space or click', async () => {
    const el = document.createElement('sf-hexa-row') as SciFiHexaRow;
    el.cells = CELLS;
    document.body.appendChild(el);
    await el.updateComplete;
    const handler = vi.fn();
    document.body.addEventListener('cell-selected', handler);

    await tab(el.shadowRoot!);
    const second = await tab(el.shadowRoot!);
    expect(second).to.equal(el.shadowRoot!.querySelectorAll('button.cell')[1]);
    await press('Enter');
    await press(' ');
    (second as HTMLElement).click();
    document.body.removeEventListener('cell-selected', handler);
    expect(
      handler.mock.calls.map(([e]) => (e as CustomEvent).detail)
    ).to.deep.equal([{cell: CELLS[1]}, {cell: CELLS[1]}, {cell: CELLS[1]}]);
    expect(focused()).to.equal(second);
  });
});
