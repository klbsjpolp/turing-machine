import { Combination, CriteriaCard, Difficulty, Digit, RuleLetters } from './gameTypes';
import { AllPossibleCards } from './criteriaLogic';
import { findSolutions } from './puzzleAnalysis';

// Share code format: see SERIALIZATION.md and docs/adr/

/**
 * Permanent card numbers used in share codes: a card's number is its index here.
 * Append only. Never reorder, remove or reuse an entry, even for a retired card,
 * or existing codes will change meaning. Maximum 128 entries (7 bits).
 */
export const ShareCodeCardIds: readonly string[] = [
  'A_parity_saphir',
  'A_threshold_saphir_lt3',
  'A_threshold_saphir_gt3',
  'A_equality_saphir_1',
  'A_equality_saphir_2',
  'A_equality_saphir_3',
  'A_equality_saphir_4',
  'A_equality_saphir_5',
  'A_parity_topaze',
  'A_threshold_topaze_lt3',
  'A_threshold_topaze_gt3',
  'A_equality_topaze_1',
  'A_equality_topaze_2',
  'A_equality_topaze_3',
  'A_equality_topaze_4',
  'A_equality_topaze_5',
  'A_parity_amethyst',
  'A_threshold_amethyst_lt3',
  'A_threshold_amethyst_gt3',
  'A_equality_amethyst_1',
  'A_equality_amethyst_2',
  'A_equality_amethyst_3',
  'A_equality_amethyst_4',
  'A_equality_amethyst_5',
  'B_compare_gt_saphir_topaze',
  'B_compare_eq_saphir_topaze',
  'B_compare_gt_topaze_saphir',
  'B_compare_eq_topaze_saphir',
  'B_compare_gt_topaze_amethyst',
  'B_compare_eq_topaze_amethyst',
  'B_compare_gt_amethyst_topaze',
  'B_compare_eq_amethyst_topaze',
  'B_compare_gt_saphir_amethyst',
  'B_compare_eq_saphir_amethyst',
  'B_compare_gt_amethyst_saphir',
  'B_compare_eq_amethyst_saphir',
  'B_smallest_is_saphir',
  'B_largest_is_saphir',
  'B_smallest_is_topaze',
  'B_largest_is_topaze',
  'B_smallest_is_amethyst',
  'B_largest_is_amethyst',
  'C_sum_gt8',
  'C_sum_gt6',
  'C_sum_gt12',
  'C_pairs_eq0',
  'C_odds_eq0',
  'C_pairs_eq1',
  'C_odds_eq1',
  'C_pairs_gt1',
  'C_odds_gt1',
  'C_all_unique',
  'C_exactly_two_equal',
  'C_all_lt4',
  'C_all_gt2',
  'C_strictly_increasing',
  'C_strictly_decreasing',
  'C_sum_is_even',
  'C_product_gt20',
  'C_product_gt35',
  'C_product_gt15',
  'D_or_pair_ST',
  'D_or_pair_TA',
  'D_or_pair_SA',
  'D_or_gt3_ST',
  'D_or_gt3_TA',
  'D_or_gt3_SA',
  'D_middle_is_even',
  'D_start_end_are_even',
  'D_sum_ST_gt_A',
  'D_sum_TA_gt_S',
  'D_sum_SA_gt_T',
  'D_range_gt2',
  'D_at_least_one_1',
  'D_at_least_one_2',
  'D_at_least_one_3',
  'D_at_least_one_4',
  'D_at_least_one_5',
  'D_count_gt3_eq_lt3',
  'M_value_saphir_vs3',
  'M_value_topaze_vs3',
  'M_value_amethyst_vs3',
  'M_value_saphir_vs4',
  'M_value_topaze_vs4',
  'M_value_amethyst_vs4',
  'M_compare_saphir_topaze',
  'M_compare_topaze_amethyst',
  'M_compare_saphir_amethyst',
  'M_sum_vs8',
  'M_sum_vs10',
  'M_count_even',
  'M_count_1',
  'M_count_3',
  'M_count_4',
  'M_repeats',
  'M_order',
  'M_which_smallest',
  'M_which_largest',
  'M_which_extremum',
  'M_which_parity',
  'M_which_eq1',
  'M_which_eq3',
  'M_which_eq4',
  'M_which_lt3',
  'M_which_lt4',
  'M_which_gt1',
  'M_which_gt3',
  'M_which_vs3',
  'M_which_compare_saphir',
  'M_which_compare_topaze',
  'M_pair_sum_4',
  'M_pair_sum_6',
  'M_sum_multiple',
];

export interface SharedPuzzle {
  solution: Combination;
  cards: CriteriaCard[];
  /** null for v1 codes, which did not store the difficulty. */
  difficulty: Difficulty | null;
  version: 1 | 2 | 3;
}

// v1 codes start with a card count of 0-4 in the same 3 bits
const V2_MARKER = 7;
const V3_MARKER = 6;
const CARD_NUMBER_BITS = 7;
const V3_RULE_BITS = 3; // v1 and v2 use 1 bit: their cards all have two rules
const MIN_CARDS = 4;
const MAX_CARDS = 8;
const CHECKSUM_BITS = 7;
const HEADER_BITS = 17; // v2 and v3
const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert']; // Order is part of the format
const OBFUSCATION_KEY = [0x42, 0x54, 0x4D, 0x47]; // "BTMG" in ASCII

const cardNumberById = new Map(ShareCodeCardIds.map((id, number) => [id, number]));
const cardById = new Map(AllPossibleCards.map(card => [card.id, card]));

const toBits = (value: number, width: number) => value.toString(2).padStart(width, '0');

/** Reads consecutive fixed-width numbers from a string of bits. */
function createBitReader(bits: string) {
  let position = 0;
  return (width: number) => {
    if (position + width > bits.length) throw new Error('Code is too short');
    const value = parseInt(bits.slice(position, position + width), 2);
    position += width;
    return value;
  };
}

/** CRC-7 (polynomial x^7 + x^3 + 1). */
function checksum(bits: string): number {
  let crc = 0;
  for (const bit of bits) {
    const feedback = (crc >> 6) ^ Number(bit);
    crc = (crc << 1) & 0x7F;
    if (feedback) crc ^= 0x09;
  }
  return crc;
}

const obfuscate = (byte: number, index: number) => byte ^ OBFUSCATION_KEY[index % OBFUSCATION_KEY.length];

function encodeBits(bits: string): string {
  const bytes = (bits.match(/.{8}/g) ?? []).map(byte => parseInt(byte, 2));
  return btoa(String.fromCharCode(...bytes.map(obfuscate)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function decodeBits(code: string): string {
  const bytes = Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
  const bits = bytes.map(obfuscate).map(byte => toBits(byte, 8)).join('');
  if (encodeBits(bits) !== code) throw new Error('Code is not in canonical form');
  return bits;
}

/** Throws unless the cards are distinct and the solution is the only one that satisfies them. */
function assertPlayable({ solution, cards }: Pick<SharedPuzzle, 'solution' | 'cards'>) {
  if (new Set(cards.map(card => card.id)).size !== cards.length) {
    throw new Error('Duplicate cards');
  }

  const solutions = findSolutions(cards);
  const isExpected = solutions.length === 1
    && solutions[0].saphir === solution.saphir
    && solutions[0].topaze === solution.topaze
    && solutions[0].amethyst === solution.amethyst;
  if (!isExpected) {
    throw new Error('The cards do not lead to exactly the given solution');
  }
}

const v3PaddingBits = (cardCount: number) =>
  (8 - (HEADER_BITS + cardCount * (CARD_NUMBER_BITS + V3_RULE_BITS) + CHECKSUM_BITS) % 8) % 8;

export function serializePuzzle(solution: Combination, cards: CriteriaCard[], difficulty: Difficulty): string {
  if (cards.length < MIN_CARDS || cards.length > MAX_CARDS) {
    throw new Error(`Serialization supports ${MIN_CARDS}-${MAX_CARDS} cards`);
  }

  let bits = toBits(V3_MARKER, 3)
    + toBits(DIFFICULTIES.indexOf(difficulty), 2)
    + toBits(cards.length - MIN_CARDS, 3)
    + [solution.saphir, solution.topaze, solution.amethyst].map(digit => toBits(digit - 1, 3)).join('');

  for (const card of cards) {
    const number = cardNumberById.get(card.id);
    if (number === undefined) throw new Error(`Unknown card ID: ${card.id}`);
    bits += toBits(number, CARD_NUMBER_BITS) + toBits(RuleLetters.indexOf(card.successRule), V3_RULE_BITS);
  }

  // Zeros before the checksum fill the last byte
  bits += '0'.repeat(v3PaddingBits(cards.length));
  return encodeBits(bits + toBits(checksum(bits), CHECKSUM_BITS));
}

/** Decodes a share code of any version. Throws if it does not describe a playable puzzle. */
export function deserializePuzzle(code: string): SharedPuzzle {
  try {
    const bits = decodeBits(code);
    const read = createBitReader(bits);

    const header = read(3);
    const version = header === V3_MARKER ? 3 : header === V2_MARKER ? 2 : 1;
    const ruleBits = version === 3 ? V3_RULE_BITS : 1;

    const readDigit = (): Digit => {
      const digit = read(3) + 1;
      if (digit > 5) throw new Error(`Invalid digit: ${digit}`);
      return digit as Digit;
    };
    const readCard = (): CriteriaCard => {
      const number = read(CARD_NUMBER_BITS);
      const card = cardById.get(ShareCodeCardIds[number]);
      if (!card) throw new Error(`Invalid card number: ${number}`);
      const rule = read(ruleBits);
      if (rule >= card.rules.length) throw new Error(`Invalid rule for ${card.id}: ${rule}`);
      return { ...card, successRule: RuleLetters[rule], testResult: null };
    };

    const difficulty = version === 1 ? null : DIFFICULTIES[read(2)];
    const cardCount = (version === 1 ? header : read(3)) + MIN_CARDS;
    if (cardCount > MAX_CARDS) throw new Error(`Invalid card count: ${cardCount}`);

    // v1 ends with 4 bits of zero padding, v2 with a checksum and v3 with both
    const headerBits = version === 1 ? 12 : HEADER_BITS;
    const paddingBits = version === 1 ? 4 : version === 2 ? 0 : v3PaddingBits(cardCount);
    const checksumBits = version === 1 ? 0 : CHECKSUM_BITS;
    const expectedLength = headerBits + cardCount * (CARD_NUMBER_BITS + ruleBits) + paddingBits + checksumBits;
    if (bits.length !== expectedLength) throw new Error('Invalid code length');
    if (checksumBits > 0 && parseInt(bits.slice(-checksumBits), 2) !== checksum(bits.slice(0, -checksumBits))) {
      throw new Error('Invalid checksum');
    }

    const solution: Combination = { saphir: readDigit(), topaze: readDigit(), amethyst: readDigit() };
    const cards = Array.from({ length: cardCount }, readCard);
    if (paddingBits > 0 && read(paddingBits) !== 0) throw new Error('Invalid padding');

    assertPlayable({ solution, cards });
    return { solution, cards, difficulty, version };
  } catch (error) {
    throw new Error(`Invalid serialization format: ${error instanceof Error ? error.message : error}`, { cause: error });
  }
}
