import {Combination, CriteriaCard, Digit, RuleLetter, RuleLetters} from './gameTypes';

// --- Helpers --- //

const colors = [
  { name: 'Saphir', id: 'saphir', key: 'saphir' as const },
  { name: 'Topaze', id: 'topaze', key: 'topaze' as const },
  { name: 'Améthyste', id: 'amethyst', key: 'amethyst' as const },
];

const colorPairs = [
  { c1: colors[0], c2: colors[1] }, // S-T
  { c1: colors[1], c2: colors[2] }, // T-A
  { c1: colors[0], c2: colors[2] }, // S-A
];

// --- Card Definition --- //

type CardInfo = Omit<CriteriaCard, 'successRule' | 'testResult'>;

/** A combination and the values derived from it that card rules can use. */
interface CombinationFacts extends Combination {
  values: Digit[];
  sum: number;
  product: number;
  pairCount: number;
  oddCount: number;
  uniqueCount: number;
  min: number;
  middle: number;
  max: number;
}

interface Rule {
  text: string;
  matches: (facts: CombinationFacts) => boolean;
}

/** A card's text together with its logic. Exactly one of its rules is the secret one. */
interface CardDefinition extends Omit<CardInfo, 'rules'> {
  rules: Rule[];
}

/** A card with two opposite rules: rule B is true whenever rule A is false. */
interface TwoRuleDefinition extends Omit<CardInfo, 'rules'> {
  ruleA: string;
  ruleB: string;
  matchesRuleA: Rule['matches'];
}

function getFacts(combination: Combination): CombinationFacts {
  const { saphir, topaze, amethyst } = combination;
  const values = [saphir, topaze, amethyst];
  const [min, middle, max] = [...values].sort((a, b) => a - b);
  const pairCount = values.filter(n => n % 2 === 0).length;
  return {
    saphir, topaze, amethyst, values, min, middle, max, pairCount,
    oddCount: 3 - pairCount,
    sum: saphir + topaze + amethyst,
    product: saphir * topaze * amethyst,
    uniqueCount: new Set(values).size,
  };
}

// --- Validation Logic --- //

/** Whether a combination satisfies one of a card's rules, secret or not. */
export function matchesRule(combination: Combination, cardId: string, rule: RuleLetter): boolean {
  const definition = DefinitionById.get(cardId)?.rules[RuleLetters.indexOf(rule)];
  if (!definition) {
    throw new Error(`Unknown card ID or rule: ${cardId}:${rule}`);
  }
  return definition.matches(getFacts(combination));
}

export function validateCriteria(combination: Combination, card: CriteriaCard): boolean {
  return matchesRule(combination, card.id, card.successRule);
}

// --- Card Generation --- //

export const AllCombinations: readonly Combination[] = Object.freeze((() => {
  const combinations: Combination[] = [];
  for (let s = 1; s <= 5; s++) {
    for (let t = 1; t <= 5; t++) {
      for (let a = 1; a <= 5; a++) {
        combinations.push({ saphir: s as Digit, topaze: t as Digit, amethyst: a as Digit });
      }
    }
  }
  return combinations;
})())

const TwoRuleDefinitions: readonly TwoRuleDefinition[] = Object.freeze((() => {
  const allCards: TwoRuleDefinition[] = [];

  // Category A: Value Conditions (24 cards)
  colors.forEach(c => {
    allCards.push({ id: `A_parity_${c.id}`, name: `Parité ${c.name}`, ruleA: `${c.name} est PAIR`, ruleB: `${c.name} est IMPAIR`, category: 'single', family: `A-parity`, matchesRuleA: v => v[c.key] % 2 === 0 });
    allCards.push({ id: `A_threshold_${c.id}_lt3`, name: `${c.name} comparé à 3`, ruleA: `${c.name} < 3`, ruleB: `${c.name} ≥ 3`, category: 'single', family: `A-threshold-3`, matchesRuleA: v => v[c.key] < 3 });
    allCards.push({ id: `A_threshold_${c.id}_gt3`, name: `${c.name} comparé à 3`, ruleA: `${c.name} > 3`, ruleB: `${c.name} ≤ 3`, category: 'single', family: `A-threshold-3`, matchesRuleA: v => v[c.key] > 3 });
    allCards.push({ id: `A_equality_${c.id}_1`, name: `${c.name} est 1`, ruleA: `${c.name} = 1`, ruleB: `${c.name} ≠ 1`, category: 'single', family: `A-value`, matchesRuleA: v => v[c.key] === 1 });
    allCards.push({ id: `A_equality_${c.id}_2`, name: `${c.name} est 2`, ruleA: `${c.name} = 2`, ruleB: `${c.name} ≠ 2`, category: 'single', family: `A-value`, matchesRuleA: v => v[c.key] === 2 });
    allCards.push({ id: `A_equality_${c.id}_3`, name: `${c.name} est 3`, ruleA: `${c.name} = 3`, ruleB: `${c.name} ≠ 3`, category: 'single', family: `A-value`, matchesRuleA: v => v[c.key] === 3 });
    allCards.push({ id: `A_equality_${c.id}_4`, name: `${c.name} est 4`, ruleA: `${c.name} = 4`, ruleB: `${c.name} ≠ 4`, category: 'single', family: `A-value`, matchesRuleA: v => v[c.key] === 4 });
    allCards.push({ id: `A_equality_${c.id}_5`, name: `${c.name} est 5`, ruleA: `${c.name} = 5`, ruleB: `${c.name} ≠ 5`, category: 'single', family: `A-value`, matchesRuleA: v => v[c.key] === 5 });
  });

  // Category B: Comparison Conditions (12 cards)
  colorPairs.forEach(p => {
    const compareFamily = `B-compare-${[p.c1.id, p.c2.id].sort().join('-')}`;
    allCards.push({ id: `B_compare_gt_${p.c1.id}_${p.c2.id}`, name: `${p.c1.name} comparé à ${p.c2.name}`, ruleA: `${p.c1.name} > ${p.c2.name}`, ruleB: `${p.c1.name} ≤ ${p.c2.name}`, category: 'comparison', family: compareFamily, matchesRuleA: v => v[p.c1.key] > v[p.c2.key] });
    allCards.push({ id: `B_compare_eq_${p.c1.id}_${p.c2.id}`, name: `Égalité ${p.c1.name}/${p.c2.name}`, ruleA: `${p.c1.name} = ${p.c2.name}`, ruleB: `${p.c1.name} ≠ ${p.c2.name}`, category: 'comparison', family: compareFamily, matchesRuleA: v => v[p.c1.key] === v[p.c2.key] });
    allCards.push({ id: `B_compare_gt_${p.c2.id}_${p.c1.id}`, name: `${p.c2.name} comparé à ${p.c1.name}`, ruleA: `${p.c2.name} > ${p.c1.name}`, ruleB: `${p.c2.name} ≤ ${p.c1.name}`, category: 'comparison', family: compareFamily, matchesRuleA: v => v[p.c2.key] > v[p.c1.key] });
    allCards.push({ id: `B_compare_eq_${p.c2.id}_${p.c1.id}`, name: `Égalité ${p.c2.name}/${p.c1.name}`, ruleA: `${p.c2.name} = ${p.c1.name}`, ruleB: `${p.c2.name} ≠ ${p.c1.name}`, category: 'comparison', family: compareFamily, matchesRuleA: v => v[p.c2.key] === v[p.c1.key] });
  });
  colors.forEach(c => {
    allCards.push({ id: `B_smallest_is_${c.id}`, name: `${c.name} est le plus petit`, ruleA: `${c.name} est le plus petit ou à égalité`, ruleB: `${c.name} n'est pas le plus petit`, category: 'comparison', family: `B-extremum-${c.id}`, matchesRuleA: v => v[c.key] === v.min });
    allCards.push({ id: `B_largest_is_${c.id}`, name: `${c.name} est le plus grand`, ruleA: `${c.name} est le plus grand ou à égalité`, ruleB: `${c.name} n'est pas le plus grand`, category: 'comparison', family: `B-extremum-${c.id}`, matchesRuleA: v => v[c.key] === v.max });
  });

  // Category C: Global Conditions (19 cards - adjusted from README for clarity)
  allCards.push({ id: 'C_sum_gt8', name: 'Somme comparée à 8', ruleA: 'Saphir + Topaze + Améthyste > 8', ruleB: 'Saphir + Topaze + Améthyste ≤ 8', category: 'global', family: 'C_sum_gt', matchesRuleA: ({ sum }) => sum > 8 });
  allCards.push({ id: 'C_sum_gt6', name: 'Somme comparée à 6', ruleA: 'Saphir + Topaze + Améthyste > 6', ruleB: 'Saphir + Topaze + Améthyste ≤ 6', category: 'global', family: 'C_sum_gt', matchesRuleA: ({ sum }) => sum > 6 });
  allCards.push({ id: 'C_sum_gt12', name: 'Somme comparée à 12', ruleA: 'Saphir + Topaze + Améthyste > 12', ruleB: 'Saphir + Topaze + Améthyste ≤ 12', category: 'global', family: 'C_sum_gt', matchesRuleA: ({ sum }) => sum > 12 });
  allCards.push({ id: 'C_pairs_eq0', name: 'Aucun pair', ruleA: 'Aucun chiffre PAIR', ruleB: 'Au moins un chiffre PAIR', category: 'global', family: 'C_pairs_eq', matchesRuleA: ({ pairCount }) => pairCount === 0 });
  allCards.push({ id: 'C_odds_eq0', name: 'Aucun impair', ruleA: 'Aucun chiffre IMPAIR', ruleB: 'Au moins un chiffre IMPAIR', category: 'global', family: 'C_pairs_eq', matchesRuleA: ({ oddCount }) => oddCount === 0 });
  allCards.push({ id: 'C_pairs_eq1', name: 'Un seul pair', ruleA: 'Un seul chiffre PAIR', ruleB: 'Zéro ou plusieurs chiffres PAIRS', category: 'global', family: 'C_pairs_eq', matchesRuleA: ({ pairCount }) => pairCount === 1 });
  allCards.push({ id: 'C_odds_eq1', name: 'Un seul impair', ruleA: 'Un seul chiffre IMPAIR', ruleB: 'Zéro ou plusieurs chiffres IMPAIRS', category: 'global', family: 'C_pairs_eq', matchesRuleA: ({ oddCount }) => oddCount === 1 });
  allCards.push({ id: 'C_pairs_gt1', name: 'Plusieurs pairs', ruleA: 'Plusieurs chiffres PAIRS', ruleB: 'Zéro ou un seul chiffre PAIR', category: 'global', family: 'C_pairs_eq', matchesRuleA: ({ pairCount }) => pairCount > 1 });
  allCards.push({ id: 'C_odds_gt1', name: 'Plusieurs impairs', ruleA: 'Plusieurs chiffres IMPAIRS', ruleB: 'Zéro ou un seul chiffre IMPAIR', category: 'global', family: 'C_pairs_eq', matchesRuleA: ({ oddCount }) => oddCount > 1 });
  allCards.push({ id: 'C_all_unique', name: 'Aucune répétition', ruleA: 'Aucune répétition', ruleB: 'Au moins deux chiffres identiques', category: 'global', family: 'C_all_unique', matchesRuleA: ({ uniqueCount }) => uniqueCount === 3 });
  allCards.push({ id: 'C_exactly_two_equal', name: 'Deux identiques', ruleA: 'Exactement deux chiffres identiques', ruleB: 'Aucune répétition ou trois chiffres identiques', category: 'global', family: 'C_exactly_two_equal', matchesRuleA: ({ uniqueCount }) => uniqueCount === 2 });
  allCards.push({ id: 'C_all_lt4', name: 'Tous < 4', ruleA: 'Tous les chiffres < 4', ruleB: 'Au moins un chiffre ≥ 4', category: 'global', family: 'C_all_lt', matchesRuleA: ({ values }) => values.every(v => v < 4) });
  allCards.push({ id: 'C_all_gt2', name: 'Tous > 2', ruleA: 'Tous les chiffres > 2', ruleB: 'Au moins un chiffre ≤ 2', category: 'global', family: 'C_all_lt', matchesRuleA: ({ values }) => values.every(v => v > 2) });
  allCards.push({ id: 'C_strictly_increasing', name: 'Ordre croissant', ruleA: 'Saphir < Topaze < Améthyste', ruleB: 'Non croissant', category: 'global', family: 'C_strictly_increasing', matchesRuleA: ({ saphir, topaze, amethyst }) => saphir < topaze && topaze < amethyst });
  allCards.push({ id: 'C_strictly_decreasing', name: 'Ordre décroissant', ruleA: 'Saphir > Topaze > Améthyste', ruleB: 'Non décroissant', category: 'global', family: 'C_strictly_increasing', matchesRuleA: ({ saphir, topaze, amethyst }) => saphir > topaze && topaze > amethyst });
  allCards.push({ id: 'C_sum_is_even', name: 'Somme paire', ruleA: 'Saphir + Topaze + Améthyste est PAIRE', ruleB: 'Saphir + Topaze + Améthyste est IMPAIRE', category: 'global', family: 'C_sum_is_even', matchesRuleA: ({ sum }) => sum % 2 === 0 });
  allCards.push({ id: 'C_product_gt20', name: 'Produit comparé à 20', ruleA: 'Saphir X Topaze X Améthyste > 20', ruleB: 'Saphir X Topaze X Améthyste ≤ 20', category: 'global', family: 'C_product_gt', matchesRuleA: ({ product }) => product > 20 });
  allCards.push({ id: 'C_product_gt35', name: 'Produit comparé à 35', ruleA: 'Saphir X Topaze X Améthyste > 35', ruleB: 'Saphir X Topaze X Améthyste ≤ 35', category: 'global', family: 'C_product_gt', matchesRuleA: ({ product }) => product > 35 });
  allCards.push({ id: 'C_product_gt15', name: 'Produit comparé à 15', ruleA: 'Saphir X Topaze X Améthyste > 15', ruleB: 'Saphir X Topaze X Améthyste ≤ 15', category: 'global', family: 'C_product_gt', matchesRuleA: ({ product }) => product > 15 });

  // Category D: Complex Conditions (ajout de family = id)
  allCards.push({ id: 'D_or_pair_ST', name: 'Saphir ou Topaze pair', ruleA: 'Saphir est PAIR ou Topaze est PAIR', ruleB: 'Saphir et Topaze sont IMPAIRS', category: 'composite', family: 'D_or_pair', matchesRuleA: ({ saphir, topaze }) => saphir % 2 === 0 || topaze % 2 === 0 });
  allCards.push({ id: 'D_or_pair_TA', name: 'Topaze ou Améthyste pair', ruleA: 'Topaze est PAIR ou Améthyste est PAIR', ruleB: 'Topaze et Améthyste sont IMPAIRS', category: 'composite', family: 'D_or_pair', matchesRuleA: ({ topaze, amethyst }) => topaze % 2 === 0 || amethyst % 2 === 0 });
  allCards.push({ id: 'D_or_pair_SA', name: 'Saphir ou Améthyste pair', ruleA: 'Saphir est PAIR ou Améthyste est PAIR', ruleB: 'Saphir et Améthyste sont IMPAIRS', category: 'composite', family: 'D_or_pair', matchesRuleA: ({ saphir, amethyst }) => saphir % 2 === 0 || amethyst % 2 === 0 });
  allCards.push({ id: 'D_or_gt3_ST', name: 'Saphir ou Topaze comparé à 3', ruleA: 'Saphir > 3 ou Topaze > 3', ruleB: 'Saphir ≤ 3 et Topaze ≤ 3', category: 'composite', family: 'D_or_gt3', matchesRuleA: ({ saphir, topaze }) => saphir > 3 || topaze > 3 });
  allCards.push({ id: 'D_or_gt3_TA', name: 'Topaze ou Améthyste comparé à 3', ruleA: 'Topaze > 3 ou Améthyste > 3', ruleB: 'Topaze ≤ 3 et Améthyste ≤ 3', category: 'composite', family: 'D_or_gt3', matchesRuleA: ({ topaze, amethyst }) => topaze > 3 || amethyst > 3 });
  allCards.push({ id: 'D_or_gt3_SA', name: 'Saphir ou Améthyste comparé à 3', ruleA: 'Saphir > 3 ou Améthyste > 3', ruleB: 'Saphir ≤ 3 et Améthyste ≤ 3', category: 'composite', family: 'D_or_gt3', matchesRuleA: ({ saphir, amethyst }) => saphir > 3 || amethyst > 3 });
  allCards.push({ id: 'D_middle_is_even', name: 'Chiffre du milieu pair', ruleA: 'Le chiffre du milieu est PAIR', ruleB: 'Le chiffre du milieu est IMPAIR ou pas de milieu', category: 'composite', family: 'D_middle_is_even', matchesRuleA: ({ uniqueCount, middle }) => uniqueCount === 3 && middle % 2 === 0 });
  allCards.push({ id: 'D_start_end_are_even', name: 'Plus petit et plus grand pairs', ruleA: 'Le plus petit et le plus grand sont PAIRS', ruleB: 'Le plus petit ou le plus grand est IMPAIR', category: 'composite', family: 'D_middle_is_even', matchesRuleA: ({ min, max }) => min % 2 === 0 && max % 2 === 0 });
  allCards.push({ id: 'D_sum_ST_gt_A', name: 'Saphir + Topaze comparé à Améthyste', ruleA: 'Saphir + Topaze > Améthyste', ruleB: 'Saphir + Topaze ≤ Améthyste', category: 'composite', family: 'D_sum_gt_', matchesRuleA: ({ saphir, topaze, amethyst }) => (saphir + topaze) > amethyst });
  allCards.push({ id: 'D_sum_TA_gt_S', name: 'Topaze + Améthyste comparé à Saphir', ruleA: 'Topaze + Améthyste > Saphir', ruleB: 'Topaze + Améthyste ≤ Saphir', category: 'composite', family: 'D_sum_gt_', matchesRuleA: ({ saphir, topaze, amethyst }) => (topaze + amethyst) > saphir });
  allCards.push({ id: 'D_sum_SA_gt_T', name: 'Saphir + Améthyste comparé à Topaze', ruleA: 'Saphir + Améthyste > Topaze', ruleB: 'Saphir + Améthyste ≤ Topaze', category: 'composite', family: 'D_sum_gt_', matchesRuleA: ({ saphir, topaze, amethyst }) => (saphir + amethyst) > topaze });
  allCards.push({ id: 'D_range_gt2', name: 'Plus grand - plus petit comparé à 2', ruleA: 'Plus grand - plus petit > 2', ruleB: 'Plus grand - plus petit ≤ 2', category: 'composite', family: 'D_range_gt2', matchesRuleA: ({ min, max }) => (max - min) > 2 });
  allCards.push({ id: 'D_at_least_one_1', name: 'Présence de 1', ruleA: 'Au moins un 1', ruleB: 'Aucun 1', category: 'composite', family: 'D_at_least_one', matchesRuleA: ({ values }) => values.includes(1) });
  allCards.push({ id: 'D_at_least_one_2', name: 'Présence de 2', ruleA: 'Au moins un 2', ruleB: 'Aucun 2', category: 'composite', family: 'D_at_least_one', matchesRuleA: ({ values }) => values.includes(2) });
  allCards.push({ id: 'D_at_least_one_3', name: 'Présence de 3', ruleA: 'Au moins un 3', ruleB: 'Aucun 3', category: 'composite', family: 'D_at_least_one', matchesRuleA: ({ values }) => values.includes(3) });
  allCards.push({ id: 'D_at_least_one_4', name: 'Présence de 4', ruleA: 'Au moins un 4', ruleB: 'Aucun 4', category: 'composite', family: 'D_at_least_one', matchesRuleA: ({ values }) => values.includes(4) });
  allCards.push({ id: 'D_at_least_one_5', name: 'Présence de 5', ruleA: 'Au moins un 5', ruleB: 'Aucun 5', category: 'composite', family: 'D_at_least_one', matchesRuleA: ({ values }) => values.includes(5) });
  allCards.push({ id: 'D_count_gt3_eq_lt3', name: 'Équilibre des nombres', ruleA: 'Nb de chiffres > 3 = Nb de chiffres < 3', ruleB: 'Nb de chiffres > 3 ≠ Nb de chiffres < 3', category: 'composite', family: 'D_count_gt3_eq_lt3', matchesRuleA: ({ values }) => values.filter(v => v > 3).length === values.filter(v => v < 3).length });

  return allCards;
})())

const colorRules = (text: (name: string) => string, matches: (value: number, facts: CombinationFacts) => boolean): Rule[] =>
  colors.map(c => ({ text: text(c.name), matches: v => matches(v[c.key], v) }));

const comparisonRules = (left: string, right: string, difference: (facts: CombinationFacts) => number): Rule[] => [
  { text: `${left} < ${right}`, matches: v => difference(v) < 0 },
  { text: `${left} = ${right}`, matches: v => difference(v) === 0 },
  { text: `${left} > ${right}`, matches: v => difference(v) > 0 },
];

const countRules = (texts: string[], count: (facts: CombinationFacts) => number): Rule[] =>
  texts.map((text, expected) => ({ text, matches: v => count(v) === expected }));

/**
 * Cards with 3 to 6 rules. Unlike a two-rule card, a single test rarely identifies
 * the secret rule: several rules can agree on the tested combination.
 */
const MultiRuleDefinitions: readonly CardDefinition[] = Object.freeze((() => {
  const cards: CardDefinition[] = [];
  const add = (id: string, name: string, family: string, rules: Rule[]) =>
    cards.push({ id, name, category: 'multiple', family, rules });

  // Comparisons with three outcomes
  [3, 4].forEach(n => colors.forEach(c => {
    add(`M_value_${c.id}_vs${n}`, `${c.name} comparé à ${n}`, `M_value_${c.id}`, comparisonRules(c.name, `${n}`, v => v[c.key] - n));
  }));
  colorPairs.forEach(({ c1, c2 }) => {
    add(`M_compare_${c1.id}_${c2.id}`, `${c1.name} comparé à ${c2.name}`, 'M_compare', comparisonRules(c1.name, c2.name, v => v[c1.key] - v[c2.key]));
  });
  [8, 10].forEach(n => {
    add(`M_sum_vs${n}`, `Somme comparée à ${n}`, 'M_sum', comparisonRules('Saphir + Topaze + Améthyste', `${n}`, v => v.sum - n));
  });

  // Counts
  add('M_count_even', 'Nombre de chiffres pairs', 'M_count_even',
    countRules(['Aucun chiffre PAIR', 'Un seul chiffre PAIR', 'Deux chiffres PAIRS', 'Trois chiffres PAIRS'], v => v.pairCount));
  [1, 3, 4].forEach(n => {
    add(`M_count_${n}`, `Nombre de ${n}`, 'M_count_digit',
      countRules([`Aucun ${n}`, `Un seul ${n}`, `Exactement deux ${n}`], v => v.values.filter(value => value === n).length));
  });
  add('M_repeats', 'Répétitions', 'M_repeats', [
    { text: 'Trois chiffres identiques', matches: v => v.uniqueCount === 1 },
    { text: 'Exactement deux chiffres identiques', matches: v => v.uniqueCount === 2 },
    { text: 'Aucune répétition', matches: v => v.uniqueCount === 3 },
  ]);
  add('M_order', 'Ordre des chiffres', 'M_order', [
    { text: 'Saphir < Topaze < Améthyste', matches: v => v.saphir < v.topaze && v.topaze < v.amethyst },
    { text: 'Saphir > Topaze > Améthyste', matches: v => v.saphir > v.topaze && v.topaze > v.amethyst },
    { text: 'Ni croissant ni décroissant', matches: v => !(v.saphir < v.topaze && v.topaze < v.amethyst) && !(v.saphir > v.topaze && v.topaze > v.amethyst) },
  ]);

  // One property, but of an unknown color
  add('M_which_smallest', 'Le plus petit', 'M_extremum', colorRules(
    name => `${name} est le plus petit, sans égalité`, (value, v) => value === v.min && v.middle > v.min));
  add('M_which_largest', 'Le plus grand', 'M_extremum', colorRules(
    name => `${name} est le plus grand, sans égalité`, (value, v) => value === v.max && v.middle < v.max));
  add('M_which_extremum', 'Un extrême, égalité permise', 'M_extremum', [
    ...colorRules(name => `${name} est le plus petit ou à égalité`, (value, v) => value === v.min),
    ...colorRules(name => `${name} est le plus grand ou à égalité`, (value, v) => value === v.max),
  ]);
  add('M_which_parity', 'Parité d\'une couleur', 'M_which_parity', [
    ...colorRules(name => `${name} est PAIR`, value => value % 2 === 0),
    ...colorRules(name => `${name} est IMPAIR`, value => value % 2 !== 0),
  ]);
  [1, 3, 4].forEach(n => {
    add(`M_which_eq${n}`, `Une couleur est ${n}`, 'M_which_equal', colorRules(name => `${name} = ${n}`, value => value === n));
  });
  [3, 4].forEach(n => {
    add(`M_which_lt${n}`, `Une couleur est sous ${n}`, 'M_which_threshold', colorRules(name => `${name} < ${n}`, value => value < n));
  });
  [1, 3].forEach(n => {
    add(`M_which_gt${n}`, `Une couleur dépasse ${n}`, 'M_which_threshold', colorRules(name => `${name} > ${n}`, value => value > n));
  });
  add('M_which_vs3', 'Une couleur comparée à 3', 'M_which_threshold', [
    ...colorRules(name => `${name} < 3`, value => value < 3),
    ...colorRules(name => `${name} > 3`, value => value > 3),
  ]);

  // Relations between colors
  add('M_which_compare_saphir', 'Saphir comparé à une autre', 'M_which_compare', [
    ...comparisonRules('Saphir', 'Topaze', v => v.saphir - v.topaze),
    ...comparisonRules('Saphir', 'Améthyste', v => v.saphir - v.amethyst),
  ]);
  add('M_which_compare_topaze', 'Topaze comparé à une autre', 'M_which_compare', [
    ...comparisonRules('Topaze', 'Saphir', v => v.topaze - v.saphir),
    ...comparisonRules('Topaze', 'Améthyste', v => v.topaze - v.amethyst),
  ]);
  [4, 6].forEach(n => {
    add(`M_pair_sum_${n}`, `Deux couleurs totalisent ${n}`, 'M_pair_sum',
      colorPairs.map(({ c1, c2 }) => ({ text: `${c1.name} + ${c2.name} = ${n}`, matches: v => v[c1.key] + v[c2.key] === n })));
  });
  add('M_sum_multiple', 'Diviseur de la somme', 'M_sum_multiple',
    [3, 4, 5].map(n => ({ text: `Saphir + Topaze + Améthyste est multiple de ${n}`, matches: v => v.sum % n === 0 })));

  return cards;
})());

const CardDefinitions: readonly CardDefinition[] = Object.freeze([
  ...TwoRuleDefinitions.map(({ ruleA, ruleB, matchesRuleA, ...info }): CardDefinition => ({
    ...info,
    rules: [{ text: ruleA, matches: matchesRuleA }, { text: ruleB, matches: v => !matchesRuleA(v) }],
  })),
  ...MultiRuleDefinitions,
]);

const DefinitionById = new Map(CardDefinitions.map(card => [card.id, card]));

export const AllPossibleCards: readonly CardInfo[] = Object.freeze(
  CardDefinitions.map(({ rules, ...info }) => ({ ...info, rules: rules.map(rule => rule.text) }))
);
