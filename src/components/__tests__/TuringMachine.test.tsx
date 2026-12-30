import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TuringMachine } from '../TuringMachine';

let root: Root;
let container: HTMLDivElement;

const button = (label: string) => {
  const found = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === label);
  if (!found) throw new Error(`Button not found: ${label}`);
  return found;
};
const click = (element: Element) => act(() => {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});
const advance = (ms: number) => act(() => {
  vi.advanceTimersByTime(ms);
});
const cards = () => container.querySelectorAll('.punch-card');
const usedCards = () => container.querySelectorAll('.punch-card.used');

const startFixture = () => {
  // Solution 5-1-4
  click(button("Arrêt d'urgence"));
  click(button('Nouveau casse-tête'));
  const input = document.querySelector('input')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'm9W9Ho_n_6TCSg');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  click(button('Commencer'));
};

describe('TuringMachine card analysis', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    vi.stubGlobal('Audio', class {
      play() { return Promise.resolve(); }
    });
    vi.spyOn(console, 'log').mockImplementation(() => {});

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<TuringMachine />));
    click(button('Commencer'));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('records the result after the punch animation', () => {
    click(cards()[0]);
    expect(usedCards()).toHaveLength(0);

    advance(1000);
    expect(usedCards()).toHaveLength(1);
    expect(button('Terminer la manche').disabled).toBe(false);
  });

  it('keeps the game abandoned when an analysis was in progress', () => {
    click(cards()[0]);
    click(button("Arrêt d'urgence"));
    advance(2000);

    expect(container.textContent).toContain("ARRÊT D'URGENCE");
    expect(container.textContent).not.toContain('Terminer la manche');
  });

  it('keeps a digit marked as impossible while an analysis was in progress', () => {
    const digitFive = () => container.querySelectorAll('.digit-selector')[4];

    click(cards()[0]);
    click(container.querySelectorAll('.toggle-impossible-btn')[4]);
    advance(2000);

    expect(digitFive().getAttribute('title')).toBe('Chiffre marqué comme impossible');
    expect(usedCards()).toHaveLength(1);
  });

  it('does not carry an analysis over into a new game', () => {
    click(cards()[0]);
    click(button("Arrêt d'urgence"));
    click(button('Nouveau casse-tête'));
    click(button('Commencer'));
    advance(2000);

    expect(cards().length).toBeGreaterThan(0);
    expect(usedCards()).toHaveLength(0);
  });

  it('blocks round, solution and digit changes until the result arrives', () => {
    click(cards()[0]);
    advance(2000);
    expect(button('Terminer la manche').disabled).toBe(false);

    click(cards()[1]);
    expect(button('Terminer la manche').disabled).toBe(true);
    expect(button('Proposer la solution').disabled).toBe(true);

    advance(1000);
    expect(usedCards()).toHaveLength(2);
    expect(button('Terminer la manche').disabled).toBe(false);
    expect(button('Proposer la solution').disabled).toBe(false);
  });

  it('analyzes the digit just tapped and locks it during the analysis', () => {
    const digit = (n: number) => container.querySelectorAll('.digit-selector')[n - 1] as HTMLButtonElement;

    click(digit(5));
    click(cards()[0]); // Before the digit animation ends
    expect(digit(4).disabled).toBe(true);

    advance(2000);
    expect(digit(5).classList.contains('selected')).toBe(true);
    expect(container.querySelector('.test-history-round-label')!.textContent).toBe('5-1-1');
  });

  it('crosses out a rule without starting an analysis', () => {
    const letter = cards()[0].querySelector('.punch-rule-toggle')!;

    click(letter);
    expect(letter.getAttribute('aria-pressed')).toBe('true');
    expect(cards()[0].classList.contains('analyzing')).toBe(false);

    click(letter);
    expect(letter.getAttribute('aria-pressed')).toBe('false');

    click(cards()[0].querySelector('.punch-card-body')!);
    expect(cards()[0].classList.contains('analyzing')).toBe(false);
  });

  it('submits the digits just tapped, even after an analysis in the same round', () => {
    startFixture();
    click(cards()[0]);
    advance(2000);

    click(button('Proposer la solution'));
    const digits = button('Valider').closest('.paper-panel')!.querySelectorAll('.digit-selector');
    click(digits[4]); // Saphir 5
    click(digits[13]); // Améthyste 4
    click(button('Valider')); // Before the digit animation ends

    expect(container.textContent).toContain('VICTOIRE');
  });

  it('warns that a wrong proposal costs two rounds and applies it', () => {
    startFixture();
    click(button('Proposer la solution'));
    expect(container.textContent).toContain('Une erreur coûte cette manche et la suivante.');
    click(button('Valider')); // 1-1-1
    expect(container.textContent).toContain('3 / 5');
  });

  it('keeps a difficulty selected when it is tapped again', () => {
    click(button("Arrêt d'urgence"));
    click(button('Nouveau casse-tête'));
    click(button('Expert'));
    expect(button('Expert').dataset.state).toBe('on');

    click(button('Commencer'));
    // The abandoned game also shows cards, so look for a button that only an active game has
    expect(button("Arrêt d'urgence")).toBeTruthy();
  });
});
