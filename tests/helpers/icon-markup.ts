/**
 * The markup of a card without what its `mdi:` icons draw: Home Assistant's `ha-icon` draws
 * those, the card only names them. The name and every other attribute stay.
 */
export const withoutMdiDrawings = (markup: string): string =>
  markup.replace(
    /(<sf-icon\b[^>]*\bicon="mdi:[^>]*>)[\s\S]*?<\/sf-icon>/g,
    '$1</sf-icon>'
  );
