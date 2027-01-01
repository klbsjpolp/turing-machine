import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { countAnalyses } from '@/lib/gameLogic';
import { GameState } from '@/lib/gameTypes';
import { getResultText } from '@/lib/share';
import { CopyButton } from './CopyButton';
import { CriteriaCardSimpleComponent } from './CriteriaCardSimple';
import { SequenceDisplay } from './SequenceDisplay';
import { TestHistory } from './TestHistory';

interface GameOverProps {
  game: GameState;
  onNewGame: () => void;
}

const endings = {
  won: { title: 'VICTOIRE!', color: 'text-green-800', text: "Félicitations! Vous avez déchiffré l'Automate." },
  lost: { title: 'SURCHARGE!', color: 'text-red-800', text: "L'Automate s'est protégé." },
  abandoned: { title: "ARRÊT D'URGENCE", color: 'text-orange-800', text: 'La solution, les vérificateurs et le journal sont révélés.' },
};

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

function describeScore(game: GameState): string {
  const analyses = countAnalyses(game);
  const machine = `Sans deviner, l'ordinateur y arrive en ${plural(game.referenceAnalyses, 'analyse')}.`;
  if (game.gameStatus !== 'won') return `${plural(analyses, 'analyse')} faite${analyses > 1 ? 's' : ''}. ${machine}`;

  const comparison = analyses < game.referenceAnalyses ? 'Vous faites mieux!'
    : analyses === game.referenceAnalyses ? "Vous l'égalez!" : '';
  return `Résolu en ${plural(analyses, 'analyse')} et ${plural(game.currentRound, 'manche')}. ${machine} ${comparison}`.trim();
}

export const GameOver: React.FC<GameOverProps> = ({ game, onNewGame }) => {
  const { title, color, text } = endings[game.gameStatus as keyof typeof endings];

  // The buttons of the game are gone, and with them the keyboard focus
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="space-y-4 lg:space-y-8">
      <div className="text-center paper-panel" role="status">
        <h2 ref={heading} tabIndex={-1} className={`focus-visible:outline-none text-3xl font-bold mb-2 ${color}`}>{title}</h2>
        <p className="text-lg">{text}</p>
        <div className="my-4 inline-block bg-black/5 p-4 rounded-lg border border-amber-900/30">
          <p>Combinaison maîtresse:</p>
          <p className="text-3xl"><SequenceDisplay {...game.masterCombination} /></p>
        </div>
        <p data-testid="score">{describeScore(game)}</p>
        <div className="flex flex-wrap justify-center gap-3 mt-4">
          <Button variant="ink" size="ink" className="primary" onClick={onNewGame}>Nouveau casse-tête</Button>
          <CopyButton label="Copier le résultat" getText={() => getResultText(game)} />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-8 items-start">
        <section className="paper-panel">
          <h2 className="paper-panel-title">Cartes critères</h2>
          <div className="space-y-4">
            {game.criteriaCards.map(card => <CriteriaCardSimpleComponent key={card.id} card={card} />)}
          </div>
        </section>
        <TestHistory history={game.testHistory} criteriaCards={game.criteriaCards} />
      </div>
    </div>
  );
};
