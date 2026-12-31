import React, { useEffect, useEffectEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useGame } from '@/hooks/useGame';
import { Colors, GameState } from '@/lib/gameTypes';
import { saveGame } from '@/lib/savedGame';
import { readCodeFromUrl, removeCodeFromUrl } from '@/lib/share';
import { NewGameDraft, reloadToUpdate, startup, useUpdateReady } from '@/lib/updates';
import { AbandonDialog } from './AbandonDialog';
import { ColorPanel } from './ColorPanel';
import { CriteriaCardComponent } from './CriteriaCard';
import { GameHeader } from './GameHeader';
import { GameOver } from './GameOver';
import { LightingOverlay } from './LightingOverlay';
import { NewGameDialog } from './NewGameDialog';
import { ProposeDialog } from './ProposeDialog';
import { StatsDialog } from './StatsDialog';
import { PuzzleInfo, StatusBar } from './StatusBar';
import { SteamBackground } from './SteamBackground';
import { TestHistory } from './TestHistory';
import { UpdateNotice } from './UpdateNotice';

type OpenDialog = 'newGame' | 'propose' | 'abandon' | 'stats' | null;

export const TuringMachine: React.FC = () => {
  const {
    game, results, analyzingCardId, resultPending, lightingEffect, announcement,
    dispatch, start, analyze, endRound, propose, abandon,
  } = useGame();
  const [linkCode] = useState(readCodeFromUrl);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(!game || linkCode || startup.newGameDraft ? 'newGame' : null);
  // On small screens, the cards and the log take turns
  const [view, setView] = useState<'cards' | 'log'>('cards');

  const toggleDialog = (dialog: OpenDialog) => (open: boolean) => setOpenDialog(open ? dialog : null);
  const isPlaying = game?.gameStatus === 'playing';

  const updateReady = useUpdateReady() && !analyzingCardId;
  const [saveFailed, setSaveFailed] = useState(false);
  const isStarted = isPlaying && game.testHistory.length > 0;

  const update = (draft: NewGameDraft | null = null) => {
    // Again, in case another tab saved its own game since
    const saved = saveGame(game);
    if (isStarted && !saved) setSaveFailed(true);
    else void reloadToUpdate(draft);
  };

  // Nothing to interrupt before the first analysis. The new game dialog does the same by itself.
  const canUpdateNow = updateReady && openDialog === null && (!game || (isPlaying && !isStarted));
  const save = useEffectEvent(() => saveGame(game));
  useEffect(() => {
    if (!canUpdateNow) return;
    save();
    void reloadToUpdate();
  }, [canUpdateNow]);

  // The end of a game is announced at the top of the page, often far above the last button used
  useEffect(() => {
    if (!isPlaying) window.scrollTo({ top: 0 });
  }, [isPlaying]);

  // Not on load: an app update can reload the page while the dialog still offers the code
  const handleNewGameOpenChange = (open: boolean) => {
    if (!open) removeCodeFromUrl();
    setOpenDialog(open ? 'newGame' : null);
  };

  const handleStart = (newGame: GameState) => {
    removeCodeFromUrl();
    start(newGame);
    setView('cards');
    setOpenDialog(null);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-dvh bg-linear-to-b from-steampunk-coal to-steampunk-dark-bronze relative overflow-x-clip">
      <SteamBackground />
      <LightingOverlay effect={lightingEffect} />

      <NewGameDialog
        open={openDialog === 'newGame'}
        onOpenChange={handleNewGameOpenChange}
        initialCode={linkCode}
        currentGame={isPlaying ? game : null}
        results={results}
        updateReady={updateReady}
        onUpdate={update}
        onStart={handleStart}
      />
      <StatsDialog open={openDialog === 'stats'} onOpenChange={toggleDialog('stats')} results={results} />
      <AbandonDialog open={openDialog === 'abandon'} onOpenChange={toggleDialog('abandon')} onConfirm={abandon} />
      {game && openDialog === 'propose' && (
        <ProposeDialog
          initial={game.currentTest}
          onClose={() => setOpenDialog(null)}
          onPropose={solution => {
            propose(solution);
            setOpenDialog(null);
          }}
        />
      )}

      <div className="machine-frame">
        <div className="rivet max-lg:hidden top-2 left-2"></div>
        <div className="rivet max-lg:hidden top-2 right-2"></div>
        <div className="rivet max-lg:hidden bottom-2 left-2"></div>
        <div className="rivet max-lg:hidden bottom-2 right-2"></div>

        <main tabIndex={-1} className="focus-visible:outline-none relative z-10 mx-auto max-w-[1600px]">
          <GameHeader onNewGame={() => setOpenDialog('newGame')} onShowStats={() => setOpenDialog('stats')} />
          <p className="sr-only" role="status">{announcement}</p>
          <UpdateNotice disabled={!updateReady} saveFailed={saveFailed && isStarted} onUpdate={() => update()} />

          {!game && (
            <div className="paper-panel max-w-lg mx-auto mt-8 text-center">
              <p className="mb-4">La machine attend une combinaison à déchiffrer.</p>
              <Button variant="ink" size="ink" className="primary" onClick={() => setOpenDialog('newGame')}>
                Choisir un casse-tête
              </Button>
            </div>
          )}

          {game && <PuzzleInfo game={game} />}
          {game && !isPlaying && <GameOver game={game} onNewGame={() => setOpenDialog('newGame')} />}

          {game && isPlaying && (
            <>
              <StatusBar game={game} />
              <div className="game-layout">
                <section className="console-area paper-panel max-lg:p-2">
                  <h2 className="paper-panel-title max-lg:sr-only">Console</h2>
                  <div className="space-y-2">
                    {Colors.map(color => (
                      <ColorPanel
                        key={color}
                        color={color}
                        selectedDigit={game.currentTest[color]}
                        onDigitSelect={(_, digit) => dispatch({ type: 'selectDigit', color, digit })}
                        disabled={game.combinationLocked || resultPending}
                        impossibleNumbers={game.impossibleNumbers[color]}
                        onToggleImpossible={(_, digit) => dispatch({ type: 'toggleImpossible', color, digit })}
                      />
                    ))}
                  </div>
                  <div className="action-bar">
                    <Button variant="ink" size="ink" onClick={endRound} disabled={resultPending || game.testsThisRound === 0}>
                      Terminer la manche
                    </Button>
                    <Button variant="ink" size="ink" onClick={() => setOpenDialog('propose')} disabled={resultPending}>
                      Proposer la solution
                    </Button>
                    <Button variant="ink" size="ink" onClick={() => setOpenDialog('abandon')} className="destructive">
                      Arrêt d'urgence
                    </Button>
                  </div>
                </section>

                <ToggleGroup
                  type="single"
                  aria-label="Afficher"
                  value={view}
                  onValueChange={value => value && setView(value as typeof view)}
                  className="grid grid-cols-2 gap-2 p-2 rounded-sm bg-steampunk-paper lg:hidden"
                >
                  <ToggleGroupItem value="cards" className="ink-button">Cartes</ToggleGroupItem>
                  <ToggleGroupItem value="log" className="ink-button">Journal</ToggleGroupItem>
                </ToggleGroup>

                <section className={`cards-area paper-panel max-lg:p-2 ${view === 'cards' ? '' : 'max-lg:hidden'}`}>
                  <h2 className="paper-panel-title max-lg:sr-only">Cartes critères</h2>
                  <details className="text-sm mb-3" open={results.length === 0}>
                    <summary className="cursor-pointer font-bold">Comment jouer</summary>
                    <p className="mt-1">
                      Une seule règle par carte est la bonne, et les bonnes règles réunies ne laissent
                      qu'une combinaison possible. Choisissez une combinaison, puis touchez le titre d'une
                      carte pour l'analyser : ✓ indique que la combinaison respecte la bonne règle. Touchez
                      une règle pour l'écarter.
                    </p>
                  </details>
                  <div className="gap-4 md:columns-2">
                    {game.criteriaCards.map(card => (
                      <CriteriaCardComponent
                        key={card.id}
                        card={card}
                        isAnalyzing={analyzingCardId === card.id}
                        canAnalyze={!analyzingCardId && game.testsThisRound < game.maxTestsPerRound}
                        onAnalyze={() => analyze(card.id)}
                        eliminatedRules={game.eliminatedRules}
                        onToggleRule={rule => dispatch({ type: 'toggleRule', cardId: card.id, rule })}
                      />
                    ))}
                  </div>
                </section>

                <div className={`log-area ${view === 'log' ? '' : 'max-lg:hidden'}`}>
                  <TestHistory history={game.testHistory} criteriaCards={game.criteriaCards} />
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};
