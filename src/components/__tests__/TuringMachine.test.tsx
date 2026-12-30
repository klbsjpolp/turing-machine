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

const abandon = () => {
  click(button("Arrêt d'urgence"));
  click(button('Révéler la solution'));
};
const newGameDialog = () => click(container.querySelector('[aria-label="Nouveau casse-tête"]')!);

const startFixture = () => {
  // Solution 5-1-4
  newGameDialog();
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
    vi.stubGlobal('scrollTo', () => {});
    localStorage.clear();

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
    abandon();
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
    abandon();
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
    const digits = button('Valider').closest('[role="dialog"]')!.querySelectorAll('.digit-selector');
    click(digits[4]); // Saphir 5
    click(digits[13]); // Améthyste 4
    click(button('Valider')); // Before the digit animation ends

    expect(container.textContent).toContain('VICTOIRE');
  });

  it('warns that a wrong proposal costs two rounds and applies it', () => {
    startFixture();
    click(button('Proposer la solution'));
    expect(document.body.textContent).toContain('Une erreur coûte cette manche et la suivante.');
    click(button('Valider')); // 1-1-1
    expect(container.textContent).toContain('3 / 5');
  });

  it('keeps a difficulty selected when it is tapped again', () => {
    abandon();
    click(button('Nouveau casse-tête'));
    click(button('Expert'));
    expect(button('Expert').dataset.state).toBe('on');

    click(button('Commencer'));
    // The abandoned game also shows cards, so look for a button that only an active game has
    expect(button("Arrêt d'urgence")).toBeTruthy();
  });

  const remount = () => {
    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<TuringMachine />));
  };

  it('asks before it reveals the solution', () => {
    click(button("Arrêt d'urgence"));
    expect(container.textContent).not.toContain('Combinaison maîtresse');

    click(button('Continuer la partie'));
    expect(button('Proposer la solution')).toBeTruthy();
  });

  it('keeps a way to start when the first dialog is closed', () => {
    localStorage.clear();
    remount();
    click(button('Fermer'));
    click(button('Choisir un casse-tête'));
    expect(button('Commencer')).toBeTruthy();
  });

  it('resumes the game after a reload', () => {
    startFixture();
    click(container.querySelectorAll('.digit-selector')[2]);
    click(cards()[0]);
    advance(2000);
    click(container.querySelector('.punch-rule-toggle')!);
    const view = () => [
      container.querySelector('.game-layout')!.textContent,
      Array.from(container.querySelectorAll('.game-layout [aria-pressed]'), e => e.getAttribute('aria-pressed')),
    ];
    const before = view();

    remount();
    expect(view()).toEqual(before);
    expect(usedCards()).toHaveLength(1);
  });

  it('counts a puzzle once in the statistics, even after a reload', () => {
    const results = () => JSON.parse(localStorage.getItem('turing-machine:results')!);
    startFixture();
    abandon();
    remount();
    expect(results()).toMatchObject([{ code: 'm9W9Ho_n_6TCSg', won: false }]);

    startFixture();
    abandon();
    expect(results()).toHaveLength(1);
  });

  it('counts a game left for another one as a loss', () => {
    startFixture();
    click(cards()[0]);
    advance(2000);
    newGameDialog();
    click(button('Commencer'));
    expect(JSON.parse(localStorage.getItem('turing-machine:results')!)).toMatchObject([{ won: false, analyses: 1 }]);
  });

  it('keeps showing the defeat after a wrong last proposal', () => {
    startFixture();
    for (let i = 0; i < 3; i++) {
      click(button('Proposer la solution'));
      click(button('Valider'));
    }
    advance(5000);
    expect(container.textContent).toContain('SURCHARGE');
    expect(container.querySelector('.animate-flicker-defeat')).toBeTruthy();
  });

  it('offers the code of a share link without dropping the game in progress', () => {
    window.history.replaceState(null, '', '/?code=m9W9Ho_n_6TCSg');
    remount();
    expect(window.location.search).toBe('');
    expect(document.querySelector('input')!.value).toBe('m9W9Ho_n_6TCSg');
    expect(document.body.textContent).toContain('abandonne la partie en cours');

    click(button('Commencer'));
    expect(container.querySelector('[data-testid="puzzle-code"]')!.textContent).toBe('m9W9Ho_n_6TCSg');
  });
});
