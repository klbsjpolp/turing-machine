import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prepareTelemetry, reportGame } from '@/lib/telemetry';
import { TuringMachine } from '../TuringMachine';

vi.mock('@/lib/telemetry', () => ({ isTelemetryEnabled: false, reportGame: vi.fn(), prepareTelemetry: vi.fn() }));
const updates = vi.hoisted(() => ({ ready: false, listeners: new Set<() => void>(), reloadToUpdate: vi.fn() }));
vi.mock('@/lib/updates', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (listener: () => void) => {
    updates.listeners.add(listener);
    return () => updates.listeners.delete(listener);
  };
  return {
    startup: { updated: false, newGameDraft: null },
    versionLabel: 'Version de test',
    reloadToUpdate: updates.reloadToUpdate,
    useUpdateReady: () => useSyncExternalStore(subscribe, () => updates.ready),
  };
});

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

  it('prepares the telemetry when a game starts, and when it is restored', () => {
    vi.mocked(prepareTelemetry).mockClear();
    click(cards()[0]);
    advance(2000);
    expect(prepareTelemetry).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<TuringMachine />));
    expect(prepareTelemetry).toHaveBeenCalledTimes(2);
  });

  describe('when a new version is ready', () => {
    const updateArrives = () => act(() => {
      updates.ready = true;
      updates.listeners.forEach(listener => listener());
    });
    beforeEach(() => updates.reloadToUpdate.mockClear());
    afterEach(() => { updates.ready = false; });

    it('reloads at once when the game has not started', () => {
      updateArrives();
      expect(updates.reloadToUpdate).toHaveBeenCalledExactlyOnceWith();
    });

    it('keeps the game that another tab saved when nothing has started here', () => {
      localStorage.setItem('turing-machine:game', '"other tab"');
      updateArrives();
      expect(updates.reloadToUpdate).toHaveBeenCalledOnce();
      expect(localStorage.getItem('turing-machine:game')).toBe('"other tab"');
    });

    it('waits during a game, and offers a button once the analysis is done', () => {
      click(cards()[0]);
      updateArrives();
      expect(button('Mettre à jour').disabled).toBe(true);
      advance(2000);
      expect(updates.reloadToUpdate).not.toHaveBeenCalled();
      click(button('Mettre à jour'));
      expect(updates.reloadToUpdate).toHaveBeenCalledOnce();
    });

    it('leaves the result on screen, then updates before the next game', () => {
      click(cards()[0]);
      advance(2000);
      updateArrives();
      abandon();
      expect(updates.reloadToUpdate).not.toHaveBeenCalled();
      click(button('Nouveau casse-tête'));
      expect(updates.reloadToUpdate).toHaveBeenCalledExactlyOnceWith({ code: '', difficulty: 'expert' });
    });

    it('updates while the next game is chosen, even during a game', () => {
      click(cards()[0]);
      advance(2000);
      newGameDialog();
      updateArrives();
      expect(updates.reloadToUpdate).toHaveBeenCalledExactlyOnceWith({ code: '', difficulty: 'expert' });
    });

    it('does not reload a game that cannot be saved', () => {
      click(cards()[0]);
      advance(2000);
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
      updateArrives();
      click(button('Mettre à jour'));
      expect(updates.reloadToUpdate).not.toHaveBeenCalled();
      expect(container.textContent).toContain('ne peut pas être sauvegardée');
    });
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
    expect(document.querySelector('input')!.value).toBe('m9W9Ho_n_6TCSg');
    expect(document.body.textContent).toContain('abandonne la partie en cours');

    click(button('Commencer'));
    expect(container.querySelector('[data-testid="puzzle-code"]')!.textContent).toBe('m9W9Ho_n_6TCSg');
    expect(window.location.search).toBe('');
  });

  const storedResults = () => JSON.parse(localStorage.getItem('turing-machine:results') ?? '[]');
  const proposeAs = () => { click(button('Proposer la solution')); click(button('Valider')); };

  it('keeps the code of a link until it is used or refused, and then forgets it', () => {
    window.history.replaceState(null, '', '/?code=m9W9Ho_n_6TCSg');
    remount();
    remount(); // As when an update reloads the page
    expect(document.querySelector('input')!.value).toBe('m9W9Ho_n_6TCSg');

    click(button('Fermer'));
    expect(window.location.search).toBe('');
    newGameDialog();
    expect(document.querySelector('input')!.value).toBe('');
  });

  it('resumes the puzzle in progress when it is started again', () => {
    startFixture();
    click(cards()[0]);
    advance(2000);
    startFixture();
    expect(usedCards()).toHaveLength(1);
    expect(storedResults()).toEqual([]);
  });

  it('does not carry an analysis over when a game replaces another', () => {
    click(cards()[0]);
    startFixture();
    advance(2000);
    expect(usedCards()).toHaveLength(0);
  });

  it('records a loss by running out of rounds', () => {
    startFixture();
    for (let round = 0; round < 5; round++) {
      click(cards()[0]);
      advance(2000);
      click(button('Terminer la manche'));
    }
    expect(container.textContent).toContain('SURCHARGE');
    expect(storedResults()).toMatchObject([{ won: false, analyses: 5 }]);
  });

  it('records a loss by wrong proposals', () => {
    startFixture();
    proposeAs(); proposeAs(); proposeAs();
    expect(storedResults()).toMatchObject([{ won: false, analyses: 0 }]);
  });

  it('reports a finished game once, and not when the puzzle is played again', () => {
    vi.mocked(reportGame).mockClear();
    startFixture();
    abandon();
    startFixture();
    abandon();
    expect(reportGame).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ serialization: 'm9W9Ho_n_6TCSg', gameStatus: 'abandoned' }), 0);
  });

  it('reports a puzzle once even when storage is full', () => {
    vi.mocked(reportGame).mockClear();
    localStorage.setItem('turing-machine:results', JSON.stringify([{ code: 'other', difficulty: 'easy', won: true, analyses: 2 }]));
    act(() => { window.dispatchEvent(new Event('storage')); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    startFixture();
    abandon();
    startFixture();
    abandon();
    expect(reportGame).toHaveBeenCalledOnce();
  });

  it('keeps the results that another tab recorded meanwhile', () => {
    startFixture();
    localStorage.setItem('turing-machine:results', JSON.stringify([{ code: 'other', difficulty: 'easy', won: true, analyses: 2 }]));
    abandon();
    expect(storedResults()).toMatchObject([{ code: 'other' }, { code: 'm9W9Ho_n_6TCSg' }]);
  });

  it('announces what the card shows, and compares the score with the machine', () => {
    startFixture();
    click(cards()[0]);
    advance(2000);
    const passed = cards()[0].querySelector('[aria-label="Bonne règle respectée"]') !== null;
    expect(container.querySelector('[role="status"]')!.textContent)
      .toContain(passed ? 'la combinaison respecte' : 'la combinaison ne respecte pas');

    click(button('Proposer la solution'));
    const digits = button('Valider').closest('[role="dialog"]')!.querySelectorAll('.digit-selector');
    click(digits[4]);
    click(digits[13]);
    click(button('Valider'));
    expect(container.querySelector('[data-testid="score"]')!.textContent).toContain('Vous faites mieux!');
  });

  it('starts the challenge of the new day when the page stayed open overnight', () => {
    vi.setSystemTime(new Date(2027, 0, 4, 23, 58));
    remount();
    newGameDialog();
    vi.setSystemTime(new Date(2027, 0, 5, 0, 8));
    click(button('Défi du jour · Facile'));
    expect(container.textContent).toContain('Défi du 5 janvier');
  });
});
