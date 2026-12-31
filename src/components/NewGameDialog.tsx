import React, { useEffect, useEffectEvent, useState } from 'react';
import { useToday } from '@/hooks/useToday';
import { CalendarDays } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { createDailyGame, getDailyDifficulty, getDailyKey } from '@/lib/daily';
import { difficultyNames, initializeGame } from '@/lib/gameLogic';
import { Difficulty, GameState } from '@/lib/gameTypes';
import { initializeGameFromSerialization } from '@/lib/initializeGameFromSerialization';
import { extractCode } from '@/lib/share';
import { GameResult } from '@/lib/stats';
import { NewGameDraft, startup } from '@/lib/updates';

interface NewGameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Code of the link that opened the app, if any. */
  initialCode: string;
  /** The game that a new one would replace. */
  currentGame: GameState | null;
  results: GameResult[];
  /** Whether the app can reload on a new version now. */
  updateReady: boolean;
  onUpdate: (draft: NewGameDraft) => void;
  onStart: (game: GameState) => void;
}

const levels = Object.entries(difficultyNames) as [Difficulty, string][];

export function NewGameDialog({ open, onOpenChange, initialCode, currentGame, results, updateReady, onUpdate, onStart }: NewGameDialogProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>(startup.newGameDraft?.difficulty ?? 'expert');
  const [code, setCode] = useState(startup.newGameDraft?.code ?? initialCode);
  const [error, setError] = useState<string | null>(null);

  // The new version first: another one could generate a different daily challenge
  const update = useEffectEvent(() => onUpdate({ code, difficulty }));
  useEffect(() => {
    if (open && updateReady) update();
  }, [open, updateReady]);

  const today = useToday();
  const dailyResult = results.find(result => result.daily === today);

  const start = (create: () => GameState, errorMessage: string) => {
    if (!open) return; // A second click or Enter while the dialog fades out
    let game: GameState;
    try {
      game = create();
    } catch (err) {
      console.error(err);
      setError(errorMessage);
      return;
    }
    setCode('');
    setError(null);
    onStart(game);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCode('');
      setError(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (code.trim()) {
      start(() => initializeGameFromSerialization(extractCode(code)), "Le code de casse-tête n'est pas valide.");
    } else {
      start(() => initializeGame(difficulty), 'Aucun casse-tête trouvé. Réessayez.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogTitle className="paper-panel-title">Nouveau casse-tête</DialogTitle>
        <DialogDescription className={currentGame ? undefined : 'sr-only'}>
          {currentGame
            ? 'Commencer un casse-tête abandonne la partie en cours.'
            : 'Choisissez le défi du jour, un niveau ou un code.'}
        </DialogDescription>

        <div>
          <Button
            variant="ink"
            size="ink"
            className="w-full"
            onClick={() => start(() => createDailyGame(getDailyKey()), 'Aucun casse-tête trouvé. Réessayez.')}
          >
            <CalendarDays aria-hidden />
            {currentGame?.daily === today ? 'Reprendre le défi du jour' : 'Défi du jour'} · {difficultyNames[getDailyDifficulty(today)]}
          </Button>
          {dailyResult && (
            <p className="text-sm mt-2">
              {dailyResult.won ? `✓ Résolu en ${dailyResult.analyses} analyse${dailyResult.analyses > 1 ? 's' : ''}` : '✗ Non résolu'}
              . Le rejouer ne change pas vos statistiques.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 border-t-2 border-dashed border-amber-800/30 pt-4">
          <div>
            <p id="difficulty-label" className="text-sm font-medium mb-1">Niveau de difficulté</p>
            <ToggleGroup
              type="single"
              aria-labelledby="difficulty-label"
              value={difficulty}
              onValueChange={value => {
                if (!value) return;
                setDifficulty(value as Difficulty);
                setCode(''); // Otherwise the code would win over the level just chosen
                setError(null);
              }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {levels.map(([level, name]) => (
                <ToggleGroupItem key={level} value={level} className="ink-button">{name}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div>
            <label htmlFor="puzzle-code" className="block text-sm font-medium mb-1">Ou entrez un code ou un lien</label>
            <Input
              id="puzzle-code"
              value={code}
              onChange={event => {
                setCode(event.target.value);
                setError(null);
              }}
              placeholder="Code de casse-tête (optionnel)"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error !== null}
              aria-describedby={error ? 'puzzle-code-error' : undefined}
            />
            {error && <p id="puzzle-code-error" role="alert" className="text-red-800 text-sm mt-1">{error}</p>}
          </div>

          <Button type="submit" variant="ink" size="ink" className="primary w-full">Commencer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
