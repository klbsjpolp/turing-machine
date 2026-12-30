import React, { useState } from 'react';
import { BarChart3, Cog, Plus, Volume2, VolumeX } from 'lucide-react';
import { isMuted, playClick, setMuted } from '@/lib/sound';

interface GameHeaderProps {
  onNewGame: () => void;
  onShowStats: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({ onNewGame, onShowStats }) => {
  const [muted, setMutedState] = useState(isMuted);

  const toggleSound = () => {
    setMuted(!muted);
    setMutedState(!muted);
    playClick(); // Silent when the sound was just turned off
  };

  return (
    <header className="flex items-center gap-2 mb-3 lg:mb-6">
      <div className="flex-1 min-w-0">
        <h1 className="flex items-center gap-2 text-base min-[380px]:text-lg sm:text-3xl xl:text-4xl font-bold text-steampunk-gold leading-tight">
          <Cog className="shrink-0 size-6 sm:size-9 animate-gear-rotate text-steampunk-brass" aria-hidden />
          Automate de déduction
        </h1>
        <p className="hidden sm:block text-lg text-steampunk-steam">
          Déchiffrez la Combinaison Maîtresse de cette Merveille Mécanique
        </p>
      </div>
      <button type="button" className="icon-button" aria-label="Nouveau casse-tête" title="Nouveau casse-tête" onClick={onNewGame}>
        <Plus aria-hidden />
      </button>
      <button type="button" className="icon-button" aria-label="Statistiques" title="Statistiques" onClick={onShowStats}>
        <BarChart3 aria-hidden />
      </button>
      <button type="button" className="icon-button" aria-label="Son" title="Son" aria-pressed={!muted} onClick={toggleSound}>
        {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
      </button>
    </header>
  );
};
