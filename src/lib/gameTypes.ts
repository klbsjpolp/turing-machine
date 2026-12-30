export type Color = 'saphir' | 'topaze' | 'amethyst';
export type Digit = 1 | 2 | 3 | 4 | 5;
export type TestResult = 'success' | 'failure' | null;
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export const RuleLetters = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export type RuleLetter = typeof RuleLetters[number];

export interface Combination {
  saphir: Digit;
  topaze: Digit;
  amethyst: Digit;
}

export interface CriteriaCard {
  id: string;
  name: string;
  rules: string[]; // Rule A first, then B, C...
  category: 'single' | 'comparison' | 'global' | 'composite' | 'multiple';
  family: string;
  successRule: RuleLetter; // Which rule triggers success (hidden from player)
  testResult: TestResult;
}

export interface ImpossibleNumbers {
  saphir: Set<Digit>;
  topaze: Set<Digit>;
  amethyst: Set<Digit>;
}

/** The rules a player has crossed out in their notes, as `cardId:rule`. */
export type EliminatedRules = ReadonlySet<`${string}:${RuleLetter}`>;

export interface GameState {
  masterCombination: Combination;
  criteriaCards: CriteriaCard[];
  currentRound: number;
  testsThisRound: number;
  maxRounds: number;
  maxTestsPerRound: number;
  currentTest: Combination;
  combinationLocked: boolean; // Whether the current combination is locked (can't be changed)
  gameStatus: 'playing' | 'won' | 'lost' | 'abandoned';
  difficulty: Difficulty;
  difficultyScore: number; // 0-100, from the analyses a logical player needs
  testHistory: Array<{
    round: number;
    test: Combination;
    cardId: string;
    result: TestResult;
  }>;
  impossibleNumbers: ImpossibleNumbers;
  eliminatedRules: EliminatedRules;
  serialization: string; // Chaîne de sérialisation du puzzle
}

export interface TestSchema {
  combination: Combination;
  cardId: string;
}
