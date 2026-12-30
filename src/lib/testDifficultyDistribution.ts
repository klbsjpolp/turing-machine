import { Difficulty } from './gameTypes';
import { analyzePuzzle } from './puzzleAnalysis';
import { difficultyRanges, generatePuzzleWithDifficulty } from './puzzleGenerator';

/** Prints how hard the generated puzzles of each level are for the reference player. */
export function testDifficultyDistribution(iterations: number) {
  for (const difficulty of Object.keys(difficultyRanges) as Difficulty[]) {
    const { maxTestsPerRound } = difficultyRanges[difficulty];
    const start = performance.now();
    const puzzles = Array.from({ length: iterations }, () => generatePuzzleWithDifficulty(difficulty));
    const generationTime = (performance.now() - start) / iterations;

    const results = puzzles.map(({ cards }) => analyzePuzzle(cards, maxTestsPerRound));
    const average = (values: number[]) => (values.reduce((sum, n) => sum + n, 0) / iterations).toFixed(1);
    console.log(`${difficulty} (${generationTime.toFixed(0)} ms par casse-tête)`);
    console.log(`  Combinaisons possibles au départ : ${average(results.map(r => r.candidates[0]))}`);
    console.log(`  Combinaisons possibles après 4 analyses : ${average(results.map(r => r.candidates[4] ?? 1))}`);
    console.log(`  Analyses nécessaires : ${average(results.map(r => r.analyses))}`);
    console.log(`  Manches nécessaires : ${average(results.map(r => r.rounds))}`);
  }
}

// Run the test when this file is executed directly
testDifficultyDistribution(200);
