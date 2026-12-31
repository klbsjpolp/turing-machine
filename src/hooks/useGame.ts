import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { LightingEffect } from '@/components/LightingOverlay';
import { validateCriteria } from '@/lib/criteriaLogic';
import { abandonGame, checkSolution } from '@/lib/gameLogic';
import { gameReducer } from '@/lib/gameReducer';
import { Combination, GameState } from '@/lib/gameTypes';
import { loadGame, saveGame } from '@/lib/savedGame';
import { playFailure, playPunch, playSuccess, playVictory } from '@/lib/sound';
import { addResult, loadResults, saveResults } from '@/lib/stats';
import { prepareTelemetry, reportGame } from '@/lib/telemetry';

const RESULT_DELAY = 1000; // Half of the card animation
const ANIMATION_DURATION = 2000;

/** The game in progress, its saved copy, the results of past games, and the timing of analyses. */
export function useGame() {
  const [game, dispatch] = useReducer(gameReducer, null, loadGame);
  const [results, setResults] = useState(loadResults);
  const [analyzingCardId, setAnalyzingCardId] = useState<string | null>(null);
  // True from the click on a card until its result is recorded
  const [resultPending, setResultPending] = useState(false);
  const [flash, setFlash] = useState<LightingEffect>('default');
  const [announcement, setAnnouncement] = useState('');
  const analysisTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    saveGame(game);
  }, [game]);
  // Also when a game in progress is restored
  const isStarted = game?.gameStatus === 'playing' && game.testHistory.length > 0;
  useEffect(() => {
    if (isStarted) prepareTelemetry();
  }, [isStarted]);
  // Another tab may finish a game too. The event only fires in the other tabs.
  useEffect(() => {
    const refresh = () => setResults(loadResults());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  useEffect(() => () => {
    analysisTimers.current.forEach(clearTimeout);
    clearTimeout(flashTimer.current);
  }, []);

  const flashFor = useCallback((effect: LightingEffect, duration = 1000) => {
    clearTimeout(flashTimer.current); // Otherwise the end of the previous flash would cut this one short
    setFlash(effect);
    flashTimer.current = setTimeout(() => setFlash('default'), duration);
  }, []);

  const cancelAnalysis = () => {
    analysisTimers.current.forEach(clearTimeout);
    analysisTimers.current = [];
    setResultPending(false);
    setAnalyzingCardId(null);
  };

  const recordResult = (finished: GameState) => {
    const stored = loadResults(); // Behind this session when storage is full or blocked
    const previous = stored.length >= results.length ? stored : results;
    const updated = addResult(previous, finished);
    saveResults(updated);
    setResults(updated);
    if (updated !== previous) void reportGame(finished, previous.length); // Not when the puzzle was already known
  };

  const start = (newGame: GameState) => {
    if (game?.gameStatus === 'playing' && game.serialization === newGame.serialization) {
      // The same puzzle: resume it, since starting over would count as a loss
      if (newGame.daily && !game.daily) dispatch({ type: 'start', game: { ...game, daily: newGame.daily } });
      return;
    }
    if (game?.gameStatus === 'playing' && game.testHistory.length > 0) recordResult(abandonGame(game));
    cancelAnalysis();
    clearTimeout(flashTimer.current);
    setFlash('default');
    setAnnouncement('');
    dispatch({ type: 'start', game: newGame });
  };

  const analyze = (cardId: string) => {
    if (!game || analyzingCardId || game.testsThisRound >= game.maxTestsPerRound) return;
    const card = game.criteriaCards.find(c => c.id === cardId);
    if (!card || card.testResult !== null) return; // The same test would give the same result

    const combination = game.currentTest;
    setAnalyzingCardId(cardId);
    setResultPending(true);
    playPunch();

    const resultTimer = setTimeout(() => {
      dispatch({ type: 'recordTest', test: { combination, cardId } });
      setResultPending(false);
      const success = validateCriteria(combination, card);
      setAnnouncement(`${card.name} : la combinaison ${success ? 'respecte' : 'ne respecte pas'} la bonne règle.`);
      flashFor(success ? 'success' : 'failure');
      (success ? playSuccess : playFailure)();
    }, RESULT_DELAY);
    const animationTimer = setTimeout(() => setAnalyzingCardId(null), ANIMATION_DURATION);
    analysisTimers.current = [resultTimer, animationTimer];
  };

  const endRound = () => {
    if (!game || resultPending) return;
    const next = gameReducer(game, { type: 'nextRound' })!;
    if (next.gameStatus === 'lost') recordResult(next);
    setAnnouncement(next.gameStatus === 'lost' ? '' : `Manche ${next.currentRound} sur ${next.maxRounds}.`);
    dispatch({ type: 'nextRound' });
    flashFor('next_round', 1500);
  };

  const propose = (solution: Combination) => {
    if (!game || resultPending) return;
    const next = gameReducer(game, { type: 'propose', solution })!;
    dispatch({ type: 'propose', solution });
    if (next.gameStatus !== 'playing') recordResult(next);

    if (checkSolution(game, solution)) {
      setAnnouncement('');
      flashFor('victory', 2500);
      playVictory();
    } else {
      setAnnouncement(next.gameStatus === 'lost' ? '' : `Solution incorrecte. Manche ${next.currentRound} sur ${next.maxRounds}.`);
      flashFor('failure');
      playFailure();
    }
  };

  const abandon = () => {
    if (!game) return;
    cancelAnalysis();
    recordResult(abandonGame(game));
    setAnnouncement('');
    dispatch({ type: 'abandon' });
  };

  // How a game ended stays visible, whatever flash is still running
  const lightingEffect: LightingEffect =
    game?.gameStatus === 'lost' ? 'defeat' : game?.gameStatus === 'abandoned' ? 'abandoned' : flash;

  return {
    game, results, analyzingCardId, resultPending, lightingEffect, announcement,
    dispatch, start, analyze, endRound, propose, abandon,
  };
}
