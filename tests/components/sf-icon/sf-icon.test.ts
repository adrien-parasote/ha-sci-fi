// @vitest-environment happy-dom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../../src/components/sf-icon/sf-icon.js';

import type {SfIcon} from '../../../src/components/sf-icon/sf-icon.js';

describe('sf-icon', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('TC-403: renders a fallback icon for unknown namespaces', async () => {
    const originalWarn = console.warn;
    console.warn = () => {};
    try {
      const el = document.createElement('sf-icon') as SfIcon;
      el.icon = 'unknown:icon';
      document.body.appendChild(el);
      await el.updateComplete;
      const path = el.querySelector('path')!;
      expect(path.getAttribute('d')).to.include('M11.5,2C6.81,2');
    } finally {
      console.warn = originalWarn;
    }
  });

  it('TC-401: renders custom icon if present in window.customIcons', async () => {
    window.customIcons = window.customIcons || {};
    window.customIcons.sf = {
      ...window.customIcons.sf,
      custom: 'M10 10 H 90 V 90 H 10 L 10 10',
    };
    const el = document.createElement('sf-icon') as SfIcon;
    el.icon = 'sf:custom';
    document.body.appendChild(el);
    await new Promise((r) => setTimeout(r, 50));
    const path = el.querySelector('path')!;
    expect(path.getAttribute('d')).to.equal('M10 10 H 90 V 90 H 10 L 10 10');
  });

  it('renders nothing when icon is empty', async () => {
    const el = document.createElement('sf-icon') as SfIcon;
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.querySelector('svg')).to.be.null;
  });

  it.each(['sf:stove', 'sci:clear-day', 'unknown:icon'])(
    'draws nothing once %s is emptied, and draws again a name given back',
    async (name) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = document.createElement('sf-icon') as SfIcon;
      el.icon = name;
      document.body.appendChild(el);
      await el.updateComplete;
      expect(el.childElementCount).toBe(1);

      el.icon = '';
      await el.updateComplete;
      expect(el.childElementCount).toBe(0);

      el.icon = name;
      await el.updateComplete;
      expect(el.childElementCount).toBe(1);
      warn.mockRestore();
    }
  );

  it('renders fallback when icon format is invalid (no prefix/name)', async () => {
    const originalWarn = console.warn;
    console.warn = () => {};
    try {
      const el = document.createElement('sf-icon') as SfIcon;
      el.icon = 'invalidformat';
      document.body.appendChild(el);
      await new Promise((r) => setTimeout(r, 10));
      await el.updateComplete;
      const path = el.querySelector('path')!;
      expect(path.getAttribute('d')).to.include('M11.5,2C6.81,2');
    } finally {
      console.warn = originalWarn;
    }
  });

  it('TC-402: renders native ha-icon if ha-icon is registered as a custom element', async () => {
    // Define ha-icon custom element for this test if not already defined
    if (!customElements.get('ha-icon')) {
      customElements.define(
        'ha-icon',
        class extends HTMLElement {
          static get observedAttributes() {
            return ['icon'];
          }
          icon = '';
          attributeChangedCallback(
            name: string,
            oldVal: string,
            newVal: string
          ) {
            if (name === 'icon') {
              this.icon = newVal;
              this.innerHTML = `<span class="mock-ha-icon-content">${newVal}</span>`;
            }
          }
        }
      );
    }

    const el = document.createElement('sf-icon') as SfIcon;
    el.icon = 'mdi:weather-sunny';
    document.body.appendChild(el);
    await el.updateComplete;

    const haIcon = el.querySelector('ha-icon');
    expect((haIcon as any).icon).to.equal('mdi:weather-sunny');

    // Verify CSS styles mapping
    const styleAttr = haIcon?.getAttribute('style');
    expect(styleAttr).to.include('--mdc-icon-size');
    expect(styleAttr).to.include('width');
    expect(styleAttr).to.include('height');
    expect(styleAttr).to.include('color');
  });

  it('registers the static icon paths onto window.customIcons on load, never the weather templates', () => {
    expect(window.customIcons).to.be.an('object');
    expect(window.customIcons?.sf).to.be.an('object');
    expect(window.customIcons?.sci).to.be.an('object');
    expect(window.customIcons?.sf?.stove).to.be.a('string');
    expect(window.customIcons?.sf?.['clear-day']).toBeUndefined(); // templates stay module-local (FR-1.1)
  });

  it('renders custom path-based icons correctly', async () => {
    const el = document.createElement('sf-icon') as SfIcon;
    el.icon = 'sf:stove';
    document.body.appendChild(el);
    await new Promise((r) => setTimeout(r, 10));
    await el.updateComplete;

    const svgElement = el.querySelector('svg')!;
    expect(svgElement).to.exist;
    const path = svgElement.querySelector('path')!;
    expect(path.getAttribute('d')).to.include('M 10.272');
  });

  it('renders animated weather icons (TemplateResult) correctly', async () => {
    const el = document.createElement('sf-icon') as SfIcon;
    el.icon = 'sci:clear-day';
    document.body.appendChild(el);
    await new Promise((r) => setTimeout(r, 10));
    await el.updateComplete;

    const svgElement = el.querySelector('svg')!;
    expect(svgElement).to.exist;
    // The weather icon clear-day has a circle with r="84" and id="cd1"
    const circle = svgElement.querySelector('circle')!;
    expect(circle.getAttribute('r')).to.equal('84');
  });
});
