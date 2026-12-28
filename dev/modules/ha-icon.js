const SVG_NS = 'http://www.w3.org/2000/svg';

/** Shown until an icon is loaded, and when it cannot be. */
const PLACEHOLDER_PATH =
  'M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4Z';

/** The name of an mdi icon. Anything else, `/` and `..` first, could lead its address to another package. */
const ICON_NAME = /^[a-z0-9-]+$/;

const ICON_STYLE = `
  :host {
    display: inline-block;
    width: 100%;
    height: 100%;
  }
  #icon-container {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  svg {
    width: 100%;
    height: 100%;
    fill: currentColor;
    display: block;
  }
`;

/** The drawing of an outline. The outline comes from the network: it is set as an attribute, never parsed as markup. */
function iconSvg(outline) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', outline ?? '');
  svg.append(path);
  return svg;
}

// ─── Mock HA Icon Custom Element (dev workbench only — CRITICAL-01 compliant) ─
export function registerMockHaIcon() {
  if (customElements.get('ha-icon')) return;

  customElements.define(
    'ha-icon',
    class extends HTMLElement {
      static get observedAttributes() {
        return ['icon'];
      }

      constructor() {
        super();
        this.attachShadow({mode: 'open'});
        const style = document.createElement('style');
        style.textContent = ICON_STYLE;
        this._container = document.createElement('div');
        this._container.id = 'icon-container';
        this._container.append(iconSvg(PLACEHOLDER_PATH));
        this.shadowRoot.append(style, this._container);
      }

      attributeChangedCallback(name, oldVal, newVal) {
        if (name === 'icon' && newVal) {
          this._loadIcon(newVal);
        }
      }

      set icon(val) {
        this.setAttribute('icon', val);
      }

      get icon() {
        return this.getAttribute('icon');
      }

      async _loadIcon(iconName) {
        const [prefix, name] = iconName.split(':');
        if (prefix !== 'mdi' || !ICON_NAME.test(name ?? '')) return;

        try {
          const res = await fetch(
            `https://unpkg.com/@mdi/svg@7.4.47/svg/${name}.svg`
          );
          if (res.ok) {
            const svgText = await res.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(svgText, 'image/svg+xml');
            const path = doc.querySelector('path');
            if (path) {
              this._container.replaceChildren(iconSvg(path.getAttribute('d')));
              return;
            }
          }
        } catch (e) {
          // Silent fallback on fetch fail
        }
        this._container.replaceChildren(iconSvg(PLACEHOLDER_PATH));
      }
    }
  );
}
