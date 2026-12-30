import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Combination, GameState, Digit, Color, Difficulty, RuleLetter } from '@/lib/gameTypes';
import { validateCriteria } from '@/lib/criteriaLogic';
import { initializeGame, performTest, nextRound, submitSolution, abandonGame, checkSolution, toggleEliminatedRule } from '@/lib/gameLogic';
import { ColorPanel } from './ColorPanel';
import { CriteriaCardComponent } from './CriteriaCard';
import { GameHeader } from './GameHeader';
import { TestHistory } from './TestHistory';
import { SteamBackground } from './SteamBackground';
import { LightingOverlay, LightingEffect } from './LightingOverlay';
import { Cog, Settings } from 'lucide-react';
import {CriteriaCardSimpleComponent} from "@/components/CriteriaCardSimple.tsx";
import {SequenceDisplay} from "@/components/SequenceDisplay.tsx";
import { NewGameDialog } from './NewGameDialog';
import { initializeGameFromSerialization } from '@/lib/initializeGameFromSerialization';

export const TuringMachine: React.FC = () => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [analyzingCardId, setAnalyzingCardId] = useState<string | null>(null);
  // True from the click on a card until its result is recorded
  const [resultPending, setResultPending] = useState(false);
  const resultPendingRef = useRef(false); // Same value, readable from delayed callbacks
  const analysisTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // The combination being proposed, separate from the one locked for this round's analyses
  const [proposedSolution, setProposedSolution] = useState<Combination | null>(null);
  const [lightingEffect, setLightingEffect] = useState<LightingEffect>('default');
  const [newGameDialogOpen, setNewGameDialogOpen] = useState(true); // Open dialog by default

  const updateResultPending = (pending: boolean) => {
    resultPendingRef.current = pending;
    setResultPending(pending);
  };

  const cancelAnalysis = () => {
    analysisTimers.current.forEach(clearTimeout);
    analysisTimers.current = [];
    updateResultPending(false);
    setAnalyzingCardId(null);
  };

  useEffect(() => () => analysisTimers.current.forEach(clearTimeout), []);

  const triggerLightingEffect = (effect: LightingEffect, duration: number | null = 1000) => {
    setLightingEffect(effect);
    if (duration) {
      setTimeout(() => setLightingEffect('default'), duration);
    }
  };

  const handleDigitSelect = (color: Color, digit: Digit) => {
    // ColorPanel calls this after its own animation, so check the current state
    // rather than the one captured when the digit was clicked.
    if (resultPendingRef.current) {
      return;
    }

    setGameState(prev => !prev || prev.combinationLocked ? prev : {
      ...prev,
      currentTest: {
        ...prev.currentTest,
        [color]: digit
      }
    });
  };

  const handleProposedDigit = (color: Color, digit: Digit) => {
    setProposedSolution(prev => prev && { ...prev, [color]: digit });
  };

  const handleToggleRule = (cardId: string, rule: RuleLetter) => {
    setGameState(prev => prev && toggleEliminatedRule(prev, cardId, rule));
  };

  const handleCardAnalyze = (cardId: string) => {
    if (!gameState || analyzingCardId || gameState.testsThisRound >= gameState.maxTestsPerRound) {
      return;
    }

    const card = gameState.criteriaCards.find((c) => c.id === cardId);
    if (!card || card.testResult !== null) return; // The same test would give the same result

    const combination = gameState.currentTest;
    setAnalyzingCardId(cardId);
    updateResultPending(true);
    console.log(`🔧 PUNCH! Inserting card ${cardId} for analysis...`);

    const resultTimer = setTimeout(() => {
      // Apply the test to the latest state so nothing done meanwhile is lost
      setGameState(prev => prev && performTest(prev, { combination, cardId }));
      updateResultPending(false);

      if (validateCriteria(combination, card)) {
        console.log('✅ DING! Analysis successful!');
        triggerLightingEffect('success');
      } else {
        console.log('❌ BUZZ! Analysis failed!');
        triggerLightingEffect('failure');
      }
    }, 1000); // Corresponds to half animation duration
    const animationTimer = setTimeout(() => {
      setAnalyzingCardId(null);
    }, 2000); // Corresponds to animation duration
    analysisTimers.current = [resultTimer, animationTimer];
  };

  const handleNextRound = () => {
    if (!gameState || resultPending) return;

    console.log('🔄 CLICK! Round completed...');
    setGameState(nextRound(gameState));
    triggerLightingEffect('next_round', 1500);
  };

  const handleSubmitSolution = () => {
    if (!gameState || !proposedSolution || resultPending) return;

    console.log(' WHOOSH! Solution submitted...');

    if (!checkSolution(gameState, proposedSolution)) {
      triggerLightingEffect('failure');
    }

    const newGameState = submitSolution(gameState, proposedSolution);
    setGameState(newGameState);
    setProposedSolution(null);
  };

  const handleNewGame = () => {
    console.log(' STEAM HISS! Opening new game dialog...');
    setNewGameDialogOpen(true);
  };

  const handleStartGame = (difficulty: Difficulty | null, serialization: string | null) => {
    console.log(' STEAM HISS! New puzzle generating...');

    // Initialize game based on whether we have a serialization string or a difficulty
    if (serialization) {
      setGameState(initializeGameFromSerialization(serialization));
    } else if (difficulty) {
      setGameState(initializeGame(difficulty));
    }

    cancelAnalysis();
    setProposedSolution(null);
    setLightingEffect('default');
    setNewGameDialogOpen(false);
  };

  const handleAbandon = () => {
    console.log(' EMERGENCY STOP! Revealing solution...');
    if (gameState) {
      cancelAnalysis();
      setGameState(abandonGame(gameState));
      setLightingEffect('abandoned');
    }
  };

  const handleToggleImpossible = (color: Color, digit: Digit) => {
    if (!gameState) return;

    setGameState(prevState => {
      const newSet = new Set(prevState.impossibleNumbers[color]);
      if (newSet.has(digit)) {
        newSet.delete(digit);
      } else {
        newSet.add(digit);
      }
      return ({
      ...prevState,
      impossibleNumbers: {
        ...prevState.impossibleNumbers,
        [color]: newSet
      }
    })});
  };

  useEffect(() => {
    if (gameState?.gameStatus === 'won') {
      triggerLightingEffect('victory', 2500);
    } else if (gameState?.gameStatus === 'lost') {
      setLightingEffect('defeat');
    }
  }, [gameState?.gameStatus]);

  const canNextRound = !resultPending && gameState?.testsThisRound > 0 && gameState?.gameStatus === 'playing';

  return (
    <div className="min-h-screen bg-linear-to-b from-steampunk-coal to-steampunk-dark-bronze relative overflow-hidden">
      <SteamBackground />
      <LightingOverlay effect={lightingEffect} />

      {/* New Game Dialog */}
      <NewGameDialog 
        open={newGameDialogOpen} 
        onOpenChange={setNewGameDialogOpen}
        onStartGame={handleStartGame}
      />

      {/* Decorative gears */}
      <div className="absolute top-4 left-4 text-steampunk-bronze animate-gear-rotate">
        <Cog size={32} />
      </div>
      <div className="absolute top-4 right-4 text-steampunk-copper animate-gear-rotate" style={{ animationDirection: 'reverse', animationDuration: '15s' }}>
        <Cog size={28} />
      </div>
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-steampunk-brass animate-gear-rotate" style={{ animationDuration: '25s' }}>
        <Cog size={24} />
      </div>

      <div className="relative p-6 border-8 border-double rounded-md shadow-inner shadow-black/50 bg-steampunk-coal bg-opacity-50 border-steampunk-bronze">
        {/* Decorative Rivets */}
        <div className="rivet top-2 left-2"></div>
        <div className="rivet top-2 right-2"></div>
        <div className="rivet bottom-2 left-2"></div>
        <div className="rivet bottom-2 right-2"></div>
        <div className="rivet top-1/2 left-2 -translate-y-1/2"></div>
        <div className="rivet top-1/2 right-2 -translate-y-1/2"></div>

        <div className="decorative-pipe pipe-1"></div>
        <div className="decorative-pipe pipe-2"></div>
        <Cog className="gear absolute top-4 right-4" size={40} />
        <Cog className="gear absolute top-4 left-4" size={40} />

        <div className="container mx-auto px-4 py-6 relative z-10">
          {gameState ? (
            <>
              <GameHeader gameState={gameState} />
            </>
          ) : null}

          {gameState?.gameStatus === 'playing' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-8">
              {/* Left Panel - Controls */}
              <div className="xl:col-span-1 space-y-6">
                <div className="paper-panel">
                  <h2 className="paper-panel-title">
                    Console de commande
                  </h2>

                  {/* Color Panels */}
                  <div className="space-y-4">
                    <ColorPanel
                      color="saphir"
                      selectedDigit={gameState.currentTest.saphir}
                      onDigitSelect={handleDigitSelect}
                      disabled={gameState.combinationLocked || resultPending}
                      impossibleNumbers={gameState.impossibleNumbers.saphir}
                      onToggleImpossible={handleToggleImpossible}
                    />
                    <ColorPanel
                      color="topaze"
                      selectedDigit={gameState.currentTest.topaze}
                      onDigitSelect={handleDigitSelect}
                      disabled={gameState.combinationLocked || resultPending}
                      impossibleNumbers={gameState.impossibleNumbers.topaze}
                      onToggleImpossible={handleToggleImpossible}
                    />
                    <ColorPanel
                      color="amethyst"
                      selectedDigit={gameState.currentTest.amethyst}
                      onDigitSelect={handleDigitSelect}
                      disabled={gameState.combinationLocked || resultPending}
                      impossibleNumbers={gameState.impossibleNumbers.amethyst}
                      onToggleImpossible={handleToggleImpossible}
                    />
                  </div>

                  {/* Control Buttons */}
                  <div className="mt-6 space-y-3 border-t-2 border-dashed border-amber-800/30 pt-4">
                    <Button
                      onClick={handleNextRound}
                      disabled={!canNextRound}
                      className="ink-button"
                    >
                      Terminer la manche
                    </Button>

                    <Button
                      onClick={() => setProposedSolution(gameState.currentTest)}
                      disabled={resultPending}
                      className="ink-button"
                    >
                      Proposer la solution
                    </Button>

                    <Button
                      onClick={handleAbandon}
                      className="ink-button destructive mt-4"
                    >
                      Arrêt d'urgence
                    </Button>
                  </div>
                </div>
              </div>

              {/* Center Panel - Criteria Cards */}
              <div className="paper-panel h-full flex flex-col">
                <div className="paper-panel-title">
                  Cartes Critères
                </div>
                <p className="text-sm opacity-75 mb-4">
                  Une seule règle par carte est la bonne, et les bonnes règles réunies ne laissent
                  qu'une combinaison possible. Touchez le titre d'une carte pour l'analyser : ✓ indique
                  que la combinaison respecte la bonne règle. Touchez une règle pour l'écarter.
                </p>
                <div className="space-y-4">
                  {gameState.criteriaCards.map((card) => (
                    <CriteriaCardComponent
                      key={card.id}
                      card={card}
                      isAnalyzing={analyzingCardId === card.id}
                      onAnalyze={() => handleCardAnalyze(card.id)}
                      eliminatedRules={gameState.eliminatedRules}
                      onToggleRule={rule => handleToggleRule(card.id, rule)}
                    />
                  ))}
                </div>
              </div>

              {/* Right Panel - History and Info */}
              <div className="xl:col-span-1">
                <TestHistory history={gameState.testHistory} criteriaCards={gameState.criteriaCards} />
              </div>
            </div>
          )}

          {/* Game Over States */}
          {gameState?.gameStatus !== 'playing' && gameState && (
            <>
              {gameState.gameStatus === 'abandoned' || gameState.gameStatus === 'won' || gameState.gameStatus === 'lost' ? (
                <div className="mt-8">
                  <div className="text-center mb-8 paper-panel">
                    {gameState.gameStatus === 'won' ? (
                      <>
                        <h2 className="text-3xl font-bold mb-4 text-green-800">
                          VICTOIRE!
                        </h2>
                        <p className="text-lg mb-2">
                          Félicitations! Vous avez déchiffré l'Automate.
                        </p>
                      </>
                    ) : gameState.gameStatus === 'lost' ? (
                      <>
                        <h2 className="text-3xl font-bold mb-4 text-red-800">
                          SURCHARGE!
                        </h2>
                        <p className="text-lg mb-2">
                          L'Automate s'est protégé.
                        </p>
                      </>
                    ) : (
                      <>
                        <h2 className="text-3xl font-bold mb-4 text-orange-600">
                          ARRÊT D'URGENCE
                        </h2>
                        <p className="text-lg mb-2">
                          La solution, les vérificateurs et le journal sont révélés.
                        </p>
                      </>
                    )}
                    <div className="mt-4 inline-block bg-black/5 p-4 rounded-lg border border-amber-900/30">
                      <p className="text-lg">Combinaison maîtresse:</p>
                      <p className="text-2xl">
                        <SequenceDisplay
                          saphir={gameState.masterCombination.saphir}
                          topaze={gameState.masterCombination.topaze}
                          amethyst={gameState.masterCombination.amethyst}
                        />
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    <div className="paper-panel h-full flex flex-col">
                      <div className="paper-panel-title">
                        Cartes critères
                      </div>
                      <div className="space-y-4">
                        {gameState.criteriaCards.map((card) => (
                          <CriteriaCardSimpleComponent
                            key={card.id}
                            card={card}
                          />
                        ))}
                      </div>
                    </div>
                    <TestHistory history={gameState.testHistory} criteriaCards={gameState.criteriaCards} />
                  </div>
                  <div className="text-center mt-6">
                    <Button
                      onClick={handleNewGame}
                      className="ink-button w-auto px-8"
                    >
                      <Settings className="mr-2" />
                      Nouveau casse-tête
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-8 text-center">
                  <div className="paper-panel max-w-lg mx-auto">
                    <Button
                      onClick={handleNewGame}
                      className="ink-button mt-4"
                    >
                      <Settings className="mr-2" />
                      Nouveau casse-tête
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Solution Mode Modal */}
          {proposedSolution && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
              <div className="paper-panel max-w-md mx-4 max-h-dvh overflow-y-auto">
                <h2 className="paper-panel-title">
                  Proposer la combinaison
                </h2>

                <div className="space-y-4 mb-6">
                  <ColorPanel
                    color="saphir"
                    selectedDigit={proposedSolution.saphir}
                    onDigitSelect={handleProposedDigit}
                    immediate
                  />
                  <ColorPanel
                    color="topaze"
                    selectedDigit={proposedSolution.topaze}
                    onDigitSelect={handleProposedDigit}
                    immediate
                  />
                  <ColorPanel
                    color="amethyst"
                    selectedDigit={proposedSolution.amethyst}
                    onDigitSelect={handleProposedDigit}
                    immediate
                  />
                </div>

                <div className="flex gap-4">
                  <Button
                    onClick={handleSubmitSolution}
                    className="ink-button flex-1"
                  >
                    Valider
                  </Button>
                  <Button
                    onClick={() => setProposedSolution(null)}
                    className="ink-button flex-1"
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
