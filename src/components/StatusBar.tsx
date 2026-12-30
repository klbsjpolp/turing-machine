import React from 'react';
import { formatDailyDate } from '@/lib/daily';
import { difficultyNames } from '@/lib/gameLogic';
import { GameState } from '@/lib/gameTypes';
import { getShareUrl } from '@/lib/share';
import { CopyButton } from './CopyButton';
import { SequenceDisplay } from './SequenceDisplay';

const Gauge: React.FC<{ label: string; value: number; max: number }> = ({ label, value, max }) => (
  <div className="status-item">
    <div className="absolute inset-x-0 bottom-0 bg-steampunk-copper/25" style={{ height: `${Math.min(1, value / max) * 100}%` }} />
    <div className="relative text-xs font-semibold">{label}</div>
    <div className="relative text-lg sm:text-2xl font-bold">{value} / {max}</div>
  </div>
);

/** Which puzzle this is, and how to send it to someone. */
export const PuzzleInfo: React.FC<{ game: GameState }> = ({ game }) => (
  <div className="paper-panel p-2! flex items-center justify-between gap-3 mb-3">
    <div className="min-w-0 text-sm">
      <div className="font-bold">
        {game.daily && `Défi du ${formatDailyDate(game.daily)} · `}{difficultyNames[game.difficulty]}
      </div>
      <div className="truncate select-all" data-testid="puzzle-code">{game.serialization}</div>
    </div>
    <CopyButton label="Copier le lien" getText={() => getShareUrl(game.serialization)} className="shrink-0" />
  </div>
);

/** Stays at the top of the screen, because the cards are read while scrolling. */
export const StatusBar: React.FC<{ game: GameState }> = ({ game }) => (
  <div className="sticky top-0 z-30 grid grid-cols-3 gap-2 py-2 mb-2 bg-steampunk-coal">
    <div className="status-item">
      <div className="text-xs font-semibold">Schéma</div>
      <div className="text-lg sm:text-2xl">
        <SequenceDisplay {...game.currentTest} />
      </div>
    </div>
    <Gauge label="Manche" value={game.currentRound} max={game.maxRounds} />
    <Gauge label="Analyses" value={game.testsThisRound} max={game.maxTestsPerRound} />
  </div>
);
