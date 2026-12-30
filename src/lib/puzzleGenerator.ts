import { Combination, CriteriaCard, Difficulty, RuleLetters } from './gameTypes';
import { AllCombinations, AllPossibleCards, matchesRule } from './criteriaLogic';
import { analyzePuzzle, findSolutions, hasNoSuperfluousCard } from './puzzleAnalysis';
import { Random } from './random';

type CardInfo = typeof AllPossibleCards[number];

interface DifficultySettings {
  maxRounds: number;
  maxTestsPerRound: number;
  /** How many cards of each kind a puzzle has. One of the mixes is picked at random. */
  cardMixes: { twoRule: number; multiRule: number }[];
  twoRuleCategories: CriteriaCard['category'][];
  maxRulesPerCard: number;
  /** Analyses the simulated players of `analyzePuzzle` must need. This is what sets the level. */
  analyses: { min: number; max: number };
  /** Combinations that must still be possible before the first analysis. */
  minCandidates: number;
}

/**
 * The number of cards does not set the difficulty: two-rule cards give away their rule
 * in one test, and more cards leave fewer possible combinations to start with. Each
 * level therefore requires a measured number of analyses. See docs/adr/0002.
 */
export const difficultyRanges: Record<Difficulty, DifficultySettings> = {
  easy: {
    maxRounds: 6,
    maxTestsPerRound: 4,
    cardMixes: [{ twoRule: 4, multiRule: 0 }, { twoRule: 5, multiRule: 0 }],
    twoRuleCategories: ['single', 'comparison'],
    maxRulesPerCard: 2,
    analyses: { min: 2, max: 3 },
    minCandidates: 4,
  },
  medium: {
    maxRounds: 5,
    maxTestsPerRound: 3,
    cardMixes: [{ twoRule: 3, multiRule: 2 }, { twoRule: 2, multiRule: 3 }],
    twoRuleCategories: ['single', 'comparison', 'global'],
    maxRulesPerCard: 3,
    analyses: { min: 4, max: 4 },
    minCandidates: 10,
  },
  hard: {
    maxRounds: 5,
    maxTestsPerRound: 3,
    cardMixes: [{ twoRule: 1, multiRule: 4 }, { twoRule: 0, multiRule: 5 }],
    twoRuleCategories: ['single', 'comparison', 'global', 'composite'],
    maxRulesPerCard: 6,
    analyses: { min: 5, max: 6 },
    minCandidates: 20,
  },
  expert: {
    maxRounds: 5,
    maxTestsPerRound: 3,
    cardMixes: [{ twoRule: 0, multiRule: 5 }, { twoRule: 0, multiRule: 6 }],
    twoRuleCategories: [],
    maxRulesPerCard: 6,
    analyses: { min: 7, max: 8 },
    minCandidates: 30,
  },
};

const MAX_ATTEMPTS = 100_000; // Most attempts end at the first, cheap checks
const VARIED_PLAYERS = 4;
const DIFFICULTIES = Object.keys(difficultyRanges) as Difficulty[];

const pickRandom = <T>(items: readonly T[], random: Random): T => items[Math.floor(random() * items.length)];

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Draws cards of different families, each with a secret rule the solution satisfies. */
function drawCards(pool: readonly CardInfo[], count: number, solution: Combination, random: Random): CriteriaCard[] {
  const families = new Set<string>();
  const cards: CriteriaCard[] = [];
  for (const card of shuffle(pool, random)) {
    if (cards.length === count) break;
    if (families.has(card.family)) continue;
    const validRules = RuleLetters.slice(0, card.rules.length).filter(rule => matchesRule(solution, card.id, rule));
    if (validRules.length === 0) continue;
    families.add(card.family);
    cards.push({ ...card, successRule: pickRandom(validRules, random), testResult: null });
  }
  return cards;
}

/** Turns a number of analyses into a 0-100 score. The hardest expert puzzles score 100. */
export function getDifficultyScore(analyses: number): number {
  return Math.min(100, Math.round(analyses / difficultyRanges.expert.analyses.max * 100));
}

/** The first level that is at least as hard as the measured number of analyses. */
export function getDifficultyForAnalyses(analyses: number): Difficulty {
  return DIFFICULTIES.find(difficulty => analyses <= difficultyRanges[difficulty].analyses.max) ?? 'expert';
}

/**
 * Generates random puzzles until one has a single solution and the measured
 * difficulty of the requested level. A seeded `random` always gives the same puzzle.
 */
export function generatePuzzleWithDifficulty(
  difficulty: Difficulty,
  random: Random = Math.random,
): { cards: CriteriaCard[]; solution: Combination; analyses: number; difficultyScore: number } {
  const weighRandomly = () => 0.9 + random() * 0.2;
  const settings = difficultyRanges[difficulty];
  const twoRulePool = AllPossibleCards.filter(card => card.rules.length === 2 && settings.twoRuleCategories.includes(card.category));
  const multiRulePool = AllPossibleCards.filter(card => card.rules.length > 2 && card.rules.length <= settings.maxRulesPerCard);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const solution = pickRandom(AllCombinations, random);
    const mix = pickRandom(settings.cardMixes, random);
    const cards = shuffle([
      ...drawCards(twoRulePool, mix.twoRule, solution, random),
      ...drawCards(multiRulePool, mix.multiRule, solution, random),
    ], random);
    if (cards.length !== mix.twoRule + mix.multiRule || findSolutions(cards).length !== 1 || !hasNoSuperfluousCard(cards)) continue;

    // A round to spare, so that running a little behind the simulated players is not fatal
    const isInRange = (analyses: number, rounds: number) =>
      analyses >= settings.analyses.min && analyses <= settings.analyses.max && rounds < settings.maxRounds;

    const reference = analyzePuzzle(cards, settings.maxTestsPerRound);
    if (reference.candidates[0] < settings.minCandidates || !isInRange(reference.analyses, reference.rounds)) continue;

    // One player can be unlucky on an easy puzzle, so others must find it as hard on average
    const players = [reference, ...Array.from({ length: VARIED_PLAYERS }, () =>
      analyzePuzzle(cards, settings.maxTestsPerRound, weighRandomly))];
    const averageAnalyses = Math.round(players.reduce((sum, { analyses }) => sum + analyses, 0) / players.length);
    if (isInRange(averageAnalyses, Math.max(...players.map(({ rounds }) => rounds)))) {
      return { cards, solution, analyses: reference.analyses, difficultyScore: getDifficultyScore(reference.analyses) };
    }
  }

  throw new Error(`No ${difficulty} puzzle found in ${MAX_ATTEMPTS} attempts`);
}
