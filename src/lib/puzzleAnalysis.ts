import { Combination, CriteriaCard, GameState, RuleLetters } from './gameTypes';
import { AllCombinations, matchesRule } from './criteriaLogic';

export interface PuzzleAnalysis {
  /** Combinations still possible before the first analysis, then after each one. */
  candidates: number[];
  /** Analyses the reference player needs to be certain of the solution. */
  analyses: number;
  /** Rounds the reference player needs. */
  rounds: number;
}

/** One way to choose a rule per card that leaves exactly one combination. */
interface Hypothesis {
  rules: number[];
  combination: number; // Index in AllCombinations
}

type RuleTable = boolean[][]; // [rule][combination index]

const ruleTables = new Map<string, RuleTable>();

function getRuleTable(card: Pick<CriteriaCard, 'id' | 'rules'>): RuleTable {
  let table = ruleTables.get(card.id);
  if (!table) {
    table = card.rules.map((_, rule) => AllCombinations.map(combination => matchesRule(combination, card.id, RuleLetters[rule])));
    ruleTables.set(card.id, table);
  }
  return table;
}

/**
 * Lists every hypothesis that is consistent with the visible cards. Players know that
 * a puzzle has a single solution, so rule choices that allow zero or several
 * combinations can be discarded without any analysis.
 */
function listHypotheses(tables: RuleTable[]): Hypothesis[] {
  const hypotheses: Hypothesis[] = [];
  const explore = (rules: number[], remaining: number[]) => {
    if (remaining.length === 0) return;
    if (rules.length === tables.length) {
      if (remaining.length === 1) hypotheses.push({ rules, combination: remaining[0] });
      return;
    }
    tables[rules.length].forEach((matches, rule) => explore([...rules, rule], remaining.filter(c => matches[c])));
  };
  explore([], AllCombinations.map((_, index) => index));
  return hypotheses;
}

const countCandidates = (hypotheses: Hypothesis[]) => new Set(hypotheses.map(h => h.combination)).size;

// Math.log2 may differ in its last bits between browsers, which could break a tie another
// way and give a different daily puzzle. Rounding keeps the sums below exact.
const PRECISION = 2 ** 20;
const plogp = (n: number) => n > 0 ? Math.round(n * Math.log2(n) * PRECISION) / PRECISION : 0;

/** Expected information, in bits, of every [card][combination] analysis. */
function getInformation(tables: RuleTable[], hypotheses: Hypothesis[]): number[][] {
  const candidates = [...new Set(hypotheses.map(h => h.combination))];
  const candidateIndex = new Map(candidates.map((combination, index) => [combination, index]));
  const total = hypotheses.length;

  return tables.map((table, card) => {
    const weights = table.map(() => new Array<number>(candidates.length).fill(0));
    hypotheses.forEach(h => weights[h.rules[card]][candidateIndex.get(h.combination)!]++);
    const candidateTotals = candidates.map((_, i) => weights.reduce((sum, w) => sum + w[i], 0));
    const entropyBefore = plogp(total) - candidateTotals.reduce((sum, n) => sum + plogp(n), 0);

    return AllCombinations.map((_, tested) => {
      const passing = weights.filter((_, rule) => table[rule][tested]);
      let passTotal = 0;
      let grouped = 0;
      candidateTotals.forEach((candidateTotal, i) => {
        const pass = passing.reduce((sum, w) => sum + w[i], 0);
        passTotal += pass;
        grouped += plogp(pass) + plogp(candidateTotal - pass);
      });
      const failTotal = total - passTotal;
      const aboutSolution = entropyBefore - (plogp(passTotal) + plogp(failTotal) - grouped);
      const aboutRules = plogp(total) - plogp(passTotal) - plogp(failTotal);
      // Learning rules only helps indirectly, but it breaks ties and avoids dead ends
      return (aboutSolution + 0.1 * aboutRules) / total;
    });
  });
}

/**
 * Plays a puzzle like a careful player who never guesses: every analysis is the one
 * that tells the most, and rounds keep the same combination as in the real game.
 * The result is deterministic by default, so it can be used to compare puzzles.
 * `weigh` returns a factor applied to the value of each choice: random factors near 1
 * give players who reason as well but do not make the same choices.
 */
export function analyzePuzzle(cards: CriteriaCard[], maxTestsPerRound: number, weigh = () => 1): PuzzleAnalysis {
  const tables = cards.map(getRuleTable);
  const secretRules = cards.map(card => RuleLetters.indexOf(card.successRule));
  let hypotheses = listHypotheses(tables);
  const candidates = [countCandidates(hypotheses)];
  const isSolved = () => candidates[candidates.length - 1] <= 1;
  let rounds = 0;

  while (!isSolved()) {
    rounds++;
    let information = getInformation(tables, hypotheses);

    // Choose the combination whose best cards tell the most together
    let tested = 0;
    let bestValue = -1;
    AllCombinations.forEach((_, combination) => {
      const value = information.map(byCombination => byCombination[combination])
        .sort((a, b) => b - a)
        .slice(0, maxTestsPerRound)
        .reduce((sum, n) => sum + n, 0) * weigh();
      if (value > bestValue + 1e-9) {
        bestValue = value;
        tested = combination;
      }
    });

    for (let test = 0; test < maxTestsPerRound && !isSolved(); test++) {
      if (test > 0) information = getInformation(tables, hypotheses);
      const values = information.map(byCombination => byCombination[tested]);
      if (Math.max(...values) < 1e-9) break;
      const weighedValues = values.map(value => value * weigh());
      const card = weighedValues.indexOf(Math.max(...weighedValues));

      const result = tables[card][secretRules[card]][tested];
      hypotheses = hypotheses.filter(h => tables[card][h.rules[card]][tested] === result);
      candidates.push(countCandidates(hypotheses));
    }
  }

  return { candidates, analyses: candidates.length - 1, rounds: Math.max(rounds, 1) };
}

/**
 * How many combinations a player could not rule out from what the game showed them.
 * More than one when a game is won means that the player guessed.
 */
export function countRemainingCandidates({ criteriaCards, testHistory }: Pick<GameState, 'criteriaCards' | 'testHistory'>): number {
  const tables = criteriaCards.map(getRuleTable);
  const entries = testHistory.map(({ test, cardId, result }) => ({
    card: criteriaCards.findIndex(card => card.id === cardId), // -1 for a wrong proposal
    tested: AllCombinations.findIndex(c => c.saphir === test.saphir && c.topaze === test.topaze && c.amethyst === test.amethyst),
    passed: result === 'success',
  }));
  return countCandidates(listHypotheses(tables).filter(({ rules, combination }) =>
    entries.every(({ card, tested, passed }) =>
      card === -1 ? combination !== tested : tables[card][rules[card]][tested] === passed)));
}

/** Whether every card is needed: without any one of them, several combinations remain. */
export function hasNoSuperfluousCard(cards: CriteriaCard[]): boolean {
  return cards.every(card => findSolutions(cards.filter(other => other !== card)).length > 1);
}

/** Combinations that satisfy the secret rule of every card. */
export function findSolutions(cards: CriteriaCard[]): Combination[] {
  const matches = cards.map(card => getRuleTable(card)[RuleLetters.indexOf(card.successRule)]);
  return AllCombinations.filter((_, combination) => matches.every(m => m[combination]));
}
