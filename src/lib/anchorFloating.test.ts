import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  floatingContainerFor,
  pickAnchoredPlacement,
  placeAnchored,
} from './anchorFloating';

describe('floatingContainerFor', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('devuelve el diálogo modal que contiene el control', () => {
    document.body.innerHTML =
      '<div role="dialog" aria-modal="true" id="d"><input id="i" /></div>';
    expect(floatingContainerFor(document.getElementById('i'))).toBe(
      document.getElementById('d'),
    );
  });

  it('devuelve document.body fuera de un diálogo o sin control', () => {
    document.body.innerHTML = '<input id="i" />';
    expect(floatingContainerFor(document.getElementById('i'))).toBe(document.body);
    expect(floatingContainerFor(null)).toBe(document.body);
  });

  it('ignora un diálogo no modal', () => {
    document.body.innerHTML = '<div role="dialog"><input id="i" /></div>';
    expect(floatingContainerFor(document.getElementById('i'))).toBe(document.body);
  });
});

describe('pickAnchoredPlacement', () => {
  it('abre debajo cuando cabe', () => {
    expect(
      pickAnchoredPlacement({
        anchor: { top: 100, bottom: 140 },
        panelHeight: 200,
        viewportHeight: 800,
      }),
    ).toEqual({ top: 144, placement: 'below' });
  });

  it('abre arriba cuando abajo no cabe y arriba hay más espacio', () => {
    expect(
      pickAnchoredPlacement({
        anchor: { top: 600, bottom: 640 },
        panelHeight: 240,
        viewportHeight: 700,
      }),
    ).toEqual({ top: 356, placement: 'above' });
  });

  it('se queda debajo si arriba hay aún menos espacio', () => {
    expect(
      pickAnchoredPlacement({
        anchor: { top: 20, bottom: 60 },
        panelHeight: 400,
        viewportHeight: 300,
      }).placement,
    ).toBe('below');
  });
});

describe('placeAnchored', () => {
  const rect = (top: number, left: number, width = 200, height = 40) =>
    ({ top, left, width, height, bottom: top + height, right: left + width }) as DOMRect;

  it('corrige el desfase cuando `fixed` no se resuelve contra el viewport', () => {
    const anchor = document.createElement('div');
    const panel = document.createElement('div');
    anchor.getBoundingClientRect = () => rect(100, 50);
    // A transformed ancestor at (30, 20): what we write lands shifted by it.
    panel.getBoundingClientRect = () =>
      rect(parseFloat(panel.style.top) + 30, parseFloat(panel.style.left) + 20);

    placeAnchored(anchor, panel);

    expect(panel.getBoundingClientRect().top).toBe(144);
    expect(panel.getBoundingClientRect().left).toBe(50);
    expect(panel.style.width).toBe('200px');
  });
});

describe('theme.css', () => {
  // jsdom does not lay anything out, so guard the CSS itself.
  const css = readFileSync(resolve(__dirname, '../styles/theme.css'), 'utf8');
  const entrances = ['animate-fadeIn', 'animate-scaleIn', 'animate-slideInEnd'];

  it.each(entrances)('.%s no deja un transform que atrape a los position: fixed', (name) => {
    const rule = new RegExp(`\\.${name} \\{\\s*animation: ([^;]+);`).exec(css)?.[1];
    expect(rule).toMatch(/\bbackwards$/);
    const keyframes = rule!.split(' ')[0];
    const body = new RegExp(`@keyframes ${keyframes} \\{[\\s\\S]*?\\n\\}`).exec(css)?.[0];
    expect(body).toMatch(/to \{[^}]*transform: none;/);
  });

  it.each(entrances)('.%s no se mueve para quien pidió menos movimiento', (name) => {
    const still = /([^{}]+)\{\s*animation: none !important;\s*\}/g;
    const selectors = [...css.matchAll(still)].map((match) => match[1]).join();
    expect(selectors).toMatch(new RegExp(`\\.${name}\\b`));
  });

  it('el foco se ve en los modos de alto contraste, que quitan las sombras', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*:focus-visible \{\s*outline: 2px solid Highlight;/,
    );
  });
});
