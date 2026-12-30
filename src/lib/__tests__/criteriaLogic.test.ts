import { describe, it, expect } from 'vitest';
import {
  validateCriteria,
  AllCombinations,
  AllPossibleCards,
  matchesRule,
} from '../criteriaLogic';
import {Combination, CriteriaCard, RuleLetters} from '../gameTypes';

describe('criteriaLogic', () => {
  describe('validateCriteria', () => {
    describe('Category A: Value Conditions', () => {
      describe('Parity tests', () => {
        it('should validate saphir parity correctly', () => {
          const cardEven: CriteriaCard = {
            id: 'A_parity_saphir',
            name: 'Saphir Parity',
            rules: ['Saphir is EVEN', 'Saphir is ODD'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-parity-saphir'
          };

          const cardOdd: CriteriaCard = { ...cardEven, successRule: 'B' };

          // Test even saphir
          expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 3 }, cardEven)).toBe(true);
          expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 3 }, cardOdd)).toBe(false);

          // Test odd saphir
          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, cardEven)).toBe(false);
          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, cardOdd)).toBe(true);
        });

        it('should validate topaze parity correctly', () => {
          const cardEven: CriteriaCard = {
            id: 'A_parity_topaze',
            name: 'Topaze Parity',
            rules: ['Topaze is EVEN', 'Topaze is ODD'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-parity-topaze'
          };

          expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, cardEven)).toBe(true);
          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, cardEven)).toBe(false);
        });

        it('should validate amethyst parity correctly', () => {
          const cardEven: CriteriaCard = {
            id: 'A_parity_amethyst',
            name: 'Amethyst Parity',
            rules: ['Amethyst is EVEN', 'Amethyst is ODD'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-parity-amethyst'
          };

          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 2 }, cardEven)).toBe(true);
          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, cardEven)).toBe(false);
        });
      });

      describe('Threshold tests', () => {
        it('should validate less than 3 correctly', () => {
          const card: CriteriaCard = {
            id: 'A_threshold_saphir_lt3',
            name: 'Saphir < 3',
            rules: ['Saphir < 3', 'Saphir ≥ 3'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-threshold-saphir-lt3'
          };

          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 3, topaze: 1, amethyst: 1 }, card)).toBe(false);
          expect(validateCriteria({ saphir: 4, topaze: 1, amethyst: 1 }, card)).toBe(false);
        });

        it('should validate greater than 3 correctly', () => {
          const card: CriteriaCard = {
            id: 'A_threshold_saphir_gt3',
            name: 'Saphir > 3',
            rules: ['Saphir > 3', 'Saphir ≤ 3'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-threshold-saphir-gt3'
          };

          expect(validateCriteria({ saphir: 4, topaze: 1, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 5, topaze: 1, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 3, topaze: 1, amethyst: 1 }, card)).toBe(false);
          expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 1 }, card)).toBe(false);
        });
      });

      describe('Equality tests', () => {
        it('should validate equality to 1 correctly', () => {
          const card: CriteriaCard = {
            id: 'A_equality_saphir_1',
            name: 'Saphir = 1',
            rules: ['Saphir = 1', 'Saphir ≠ 1'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-equality-saphir-1'
          };

          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 1 }, card)).toBe(false);
        });

        it('should validate equality to 3 correctly', () => {
          const card: CriteriaCard = {
            id: 'A_equality_topaze_3',
            name: 'Topaze = 3',
            rules: ['Topaze = 3', 'Topaze ≠ 3'],
            category: 'single',
            successRule: 'A',
            testResult: null,
            family: 'A-equality-topaze-3'
          };

          expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 1 }, card)).toBe(false);
        });
      });
    });

    describe('Category B: Comparison Conditions', () => {
      describe('Greater than comparisons', () => {
        it('should validate saphir > topaze correctly', () => {
          const card: CriteriaCard = {
            id: 'B_compare_gt_saphir_topaze',
            name: 'Saphir > Topaze',
            rules: ['Saphir > Topaze', 'Saphir ≤ Topaze'],
            category: 'comparison',
            successRule: 'A',
            testResult: null,
            family: 'B-compare-gt-saphir-topaze'
          };

          expect(validateCriteria({ saphir: 3, topaze: 2, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 2, topaze: 3, amethyst: 1 }, card)).toBe(false);
          expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 1 }, card)).toBe(false);
        });

        it('should validate topaze > amethyst correctly', () => {
          const card: CriteriaCard = {
            id: 'B_compare_gt_topaze_amethyst',
            name: 'Topaze > Amethyst',
            rules: ['Topaze > Amethyst', 'Topaze ≤ Amethyst'],
            category: 'comparison',
            successRule: 'A',
            testResult: null,
            family: 'B-compare-gt-topaze-amethyst'
          };

          expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 2 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false);
        });
      });

      describe('Equality comparisons', () => {
        it('should validate saphir = topaze correctly', () => {
          const card: CriteriaCard = {
            id: 'B_compare_eq_saphir_topaze',
            name: 'Saphir = Topaze',
            rules: ['Saphir = Topaze', 'Saphir ≠ Topaze'],
            category: 'comparison',
            successRule: 'A',
            testResult: null,
            family: 'B-compare-eq-saphir-topaze'
          };

          expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 1 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 2, topaze: 3, amethyst: 1 }, card)).toBe(false);
        });
      });

      describe('Extremum tests', () => {
        it('should validate smallest value correctly', () => {
          const card: CriteriaCard = {
            id: 'B_smallest_is_saphir',
            name: 'Smallest is Saphir',
            rules: ['Smallest is Saphir', 'Smallest is not Saphir'],
            category: 'comparison',
            successRule: 'A',
            testResult: null,
            family: 'B-smallest-is-saphir'
          };

          expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 3 }, card)).toBe(false);
          expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 2 }, card)).toBe(true); // tied for smallest
        });

        it('should validate largest value correctly', () => {
          const card: CriteriaCard = {
            id: 'B_largest_is_amethyst',
            name: 'Largest is Amethyst',
            rules: ['Largest is Amethyst', 'Largest is not Amethyst'],
            category: 'comparison',
            successRule: 'A',
            testResult: null,
            family: 'B-largest-is-amethyst'
          };

          expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true);
          expect(validateCriteria({ saphir: 3, topaze: 2, amethyst: 1 }, card)).toBe(false);
        });
      });
    });

    describe('Category C: Global Conditions', () => {
      it('should validate sum > 8 correctly', () => {
        const card: CriteriaCard = {
          id: 'C_sum_gt8',
          name: 'Sum > 8',
          rules: ['Sum > 8', 'Sum ≤ 8'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-sum-gt8'
        };

        expect(validateCriteria({ saphir: 3, topaze: 3, amethyst: 3 }, card)).toBe(true); // 9 > 8
        expect(validateCriteria({ saphir: 2, topaze: 3, amethyst: 3 }, card)).toBe(false); // 8 ≤ 8
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false); // 6 ≤ 8
      });

      it('should validate exactly one pair correctly', () => {
        const card: CriteriaCard = {
          id: 'C_pairs_eq1',
          name: 'One Pair',
          rules: ['One pair', 'Not one pair'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-pairs-eq1'
        };

        expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 3 }, card)).toBe(true); // one even (2)
        expect(validateCriteria({ saphir: 2, topaze: 4, amethyst: 3 }, card)).toBe(false); // two evens
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 5 }, card)).toBe(false); // no evens
      });

      it('should validate more than one odd correctly', () => {
        const card: CriteriaCard = {
          id: 'C_odds_gt1',
          name: 'More than one odd',
          rules: ['More than one odd', 'One or zero odds'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-odds-gt1'
        };

        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 2 }, card)).toBe(true); // two odds
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 5 }, card)).toBe(true); // three odds
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 4 }, card)).toBe(false); // one odd
        expect(validateCriteria({ saphir: 2, topaze: 4, amethyst: 2 }, card)).toBe(false); // zero odds
      });

      it('should validate all unique correctly', () => {
        const card: CriteriaCard = {
          id: 'C_all_unique',
          name: 'All unique',
          rules: ['All unique', 'Not all unique'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-all-unique'
        };

        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, card)).toBe(false);
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 2 }, card)).toBe(false);
      });

      it('should validate exactly two equal correctly', () => {
        const card: CriteriaCard = {
          id: 'C_exactly_two_equal',
          name: 'Exactly two equal',
          rules: ['Exactly two equal', 'Not exactly two equal'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-exactly-two-equal'
        };

        expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false); // all unique
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 2 }, card)).toBe(false); // all same
      });

      it('should validate all < 4 correctly', () => {
        const card: CriteriaCard = {
          id: 'C_all_lt4',
          name: 'All < 4',
          rules: ['All < 4', 'At least one ≥ 4'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-all-lt4'
        };

        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 4 }, card)).toBe(false);
        expect(validateCriteria({ saphir: 4, topaze: 5, amethyst: 3 }, card)).toBe(false);
      });

      it('should validate strictly increasing correctly', () => {
        const card: CriteriaCard = {
          id: 'C_strictly_increasing',
          name: 'Strictly increasing',
          rules: ['S < T < A', 'Not strictly increasing'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-strictly-increasing'
        };

        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 5 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 3 }, card)).toBe(false); // equal
        expect(validateCriteria({ saphir: 3, topaze: 2, amethyst: 1 }, card)).toBe(false); // decreasing
      });

      it('should validate strictly decreasing correctly', () => {
        const card: CriteriaCard = {
          id: 'C_strictly_decreasing',
          name: 'Strictly decreasing',
          rules: ['S > T > A', 'Not strictly decreasing'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-strictly-decreasing'
        };

        expect(validateCriteria({ saphir: 3, topaze: 2, amethyst: 1 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 5, topaze: 3, amethyst: 1 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false);
      });

      it('should validate sum is even correctly', () => {
        const card: CriteriaCard = {
          id: 'C_sum_is_even',
          name: 'Sum is even',
          rules: ['Sum is even', 'Sum is odd'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-sum-is-even'
        };

        expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 2 }, card)).toBe(true); // 4
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 2 }, card)).toBe(true); // 6
        expect(validateCriteria({ saphir: 1, topaze: 1, amethyst: 1 }, card)).toBe(false); // 3
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 2 }, card)).toBe(false); // 5
      });

      it('should validate product > 20 correctly', () => {
        const card: CriteriaCard = {
          id: 'C_product_gt20',
          name: 'Product > 20',
          rules: ['Product > 20', 'Product ≤ 20'],
          category: 'global',
          successRule: 'A',
          testResult: null,
          family: 'C-product-gt20'
        };

        expect(validateCriteria({ saphir: 3, topaze: 4, amethyst: 2 }, card)).toBe(true); // 24 > 20
        expect(validateCriteria({ saphir: 5, topaze: 5, amethyst: 1 }, card)).toBe(true); // 25 > 20
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 5 }, card)).toBe(false); // 20 ≤ 20
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false); // 6 ≤ 20
      });
    });

    describe('Category D: Complex Conditions', () => {
      it('should validate OR pair ST correctly', () => {
        const card: CriteriaCard = {
          id: 'D_or_pair_ST',
          name: 'Saphir or Topaze is even',
          rules: ['S even OR T even', 'S odd AND T odd'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-or-pair-ST'
        };

        expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 3 }, card)).toBe(true); // S even
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true); // T even
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 3 }, card)).toBe(true); // both even
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 2 }, card)).toBe(false); // both odd
      });

      it('should validate OR gt3 SA correctly', () => {
        const card: CriteriaCard = {
          id: 'D_or_gt3_SA',
          name: 'Saphir > 3 or Amethyst > 3',
          rules: ['S > 3 OR A > 3', 'S ≤ 3 AND A ≤ 3'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-or-gt3-SA'
        };

        expect(validateCriteria({ saphir: 4, topaze: 1, amethyst: 2 }, card)).toBe(true); // S > 3
        expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 4 }, card)).toBe(true); // A > 3
        expect(validateCriteria({ saphir: 4, topaze: 1, amethyst: 5 }, card)).toBe(true); // both > 3
        expect(validateCriteria({ saphir: 3, topaze: 1, amethyst: 2 }, card)).toBe(false); // both ≤ 3
      });

      it('should validate middle is even correctly', () => {
        const card: CriteriaCard = {
          id: 'D_middle_is_even',
          name: 'Middle is even',
          rules: ['Middle is even', 'Middle is odd or no middle'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-middle-is-even'
        };

        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true); // middle = 2
        expect(validateCriteria({ saphir: 3, topaze: 2, amethyst: 1 }, card)).toBe(true); // middle = 2
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 5 }, card)).toBe(false); // middle = 3
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 2 }, card)).toBe(false); // no unique middle
      });

      it('should validate sum ST > A correctly', () => {
        const card: CriteriaCard = {
          id: 'D_sum_ST_gt_A',
          name: 'S + T > A',
          rules: ['S + T > A', 'S + T ≤ A'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-sum-ST-gt-A'
        };

        expect(validateCriteria({ saphir: 3, topaze: 2, amethyst: 4 }, card)).toBe(true); // 5 > 4
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 3 }, card)).toBe(true); // 4 > 3
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 4 }, card)).toBe(false); // 3 ≤ 4
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 4 }, card)).toBe(false); // 4 ≤ 4
      });

      it('should validate range > 2 correctly', () => {
        const card: CriteriaCard = {
          id: 'D_range_gt2',
          name: 'Range > 2',
          rules: ['Max - Min > 2', 'Max - Min ≤ 2'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-range-gt2'
        };

        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 5 }, card)).toBe(true); // 5-1 = 4 > 2
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 4 }, card)).toBe(true); // 4-1 = 3 > 2
        expect(validateCriteria({ saphir: 2, topaze: 3, amethyst: 4 }, card)).toBe(false); // 4-2 = 2 ≤ 2
        expect(validateCriteria({ saphir: 3, topaze: 3, amethyst: 3 }, card)).toBe(false); // 3-3 = 0 ≤ 2
      });

      it('should validate at least one 2 correctly', () => {
        const card: CriteriaCard = {
          id: 'D_at_least_one_2',
          name: 'At least one 2',
          rules: ['At least one 2', 'No 2'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-at-least-one-2'
        };

        expect(validateCriteria({ saphir: 2, topaze: 1, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 2 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 2, topaze: 2, amethyst: 2 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 4 }, card)).toBe(false);
      });

      it('should validate at least one 4 correctly', () => {
        const card: CriteriaCard = {
          id: 'D_at_least_one_4',
          name: 'At least one 4',
          rules: ['At least one 4', 'No 4'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-at-least-one-4'
        };

        expect(validateCriteria({ saphir: 4, topaze: 1, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 4, amethyst: 3 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 3, amethyst: 4 }, card)).toBe(true);
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false);
      });

      it('should validate count gt3 equals lt3 correctly', () => {
        const card: CriteriaCard = {
          id: 'D_count_gt3_eq_lt3',
          name: 'Count >3 = Count <3',
          rules: ['Count >3 = Count <3', 'Count >3 ≠ Count <3'],
          category: 'composite',
          successRule: 'A',
          testResult: null,
          family: 'D-count-gt3-eq-lt3'
        };

        expect(validateCriteria({ saphir: 1, topaze: 4, amethyst: 3 }, card)).toBe(true); // 1 > 3, 1 < 3
        expect(validateCriteria({ saphir: 2, topaze: 5, amethyst: 3 }, card)).toBe(true); // 1 > 3, 1 < 3
        expect(validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toBe(false); // 0 > 3, 2 < 3
        expect(validateCriteria({ saphir: 4, topaze: 5, amethyst: 3 }, card)).toBe(false); // 2 > 3, 0 < 3
      });
    });

    describe('Rule B logic', () => {
      it('should return opposite result when successRule is B', () => {
        const cardA: CriteriaCard = {
          id: 'A_parity_saphir',
          name: 'Saphir Parity',
          rules: ['Saphir is EVEN', 'Saphir is ODD'],
          category: 'single',
          successRule: 'A',
          testResult: null,
          family: 'A-parity-saphir'
        };

        const cardB: CriteriaCard = { ...cardA, successRule: 'B' };

        const combination: Combination = { saphir: 2, topaze: 1, amethyst: 3 }; // saphir is even

        expect(validateCriteria(combination, cardA)).toBe(true); // Rule A: even succeeds
        expect(validateCriteria(combination, cardB)).toBe(false); // Rule B: even fails (wants odd)
      });
    });

    describe('Invalid card IDs', () => {
      it('should return false for unknown card IDs', () => {
        const card: CriteriaCard = {
          id: 'UNKNOWN_CARD',
          name: 'Unknown',
          rules: ['Unknown', 'Unknown'],
          category: 'single',
          successRule: 'A',
          testResult: null,
          family: 'unknown'
        };

        expect(() => validateCriteria({ saphir: 1, topaze: 2, amethyst: 3 }, card)).toThrow();
      });
    });
  });

  describe('Edge cases and boundary conditions', () => {
    it('should handle all minimum values', () => {
      const combination: Combination = { saphir: 1, topaze: 1, amethyst: 1 };

      const card: CriteriaCard = {
        id: 'C_sum_gt8',
        name: 'Sum > 8',
        rules: ['Sum > 8', 'Sum ≤ 8'],
        category: 'global',
        successRule: 'A',
        testResult: null,
        family: 'C-sum-gt8'
      };

      expect(validateCriteria(combination, card)).toBe(false); // sum = 3 ≤ 8
    });

    it('should handle all maximum values', () => {
      const combination: Combination = { saphir: 5, topaze: 5, amethyst: 5 };

      const card: CriteriaCard = {
        id: 'C_sum_gt8',
        name: 'Sum > 8',
        rules: ['Sum > 8', 'Sum ≤ 8'],
        category: 'global',
        successRule: 'A',
        testResult: null,
        family: 'C-sum-gt8'
      };

      expect(validateCriteria(combination, card)).toBe(true); // sum = 15 > 8
    });

    it('should handle boundary values for thresholds', () => {
      const card: CriteriaCard = {
        id: 'A_threshold_saphir_gt3',
        name: 'Saphir > 3',
        rules: ['Saphir > 3', 'Saphir ≤ 3'],
        category: 'single',
        successRule: 'A',
        testResult: null,
        family: 'A-threshold-saphir-gt3'
      };

      expect(validateCriteria({ saphir: 3, topaze: 1, amethyst: 1 }, card)).toBe(false); // exactly 3
      expect(validateCriteria({ saphir: 4, topaze: 1, amethyst: 1 }, card)).toBe(true); // just above 3
    });
  });

  describe('Multi-rule cards', () => {
    const matchingRules = (cardId: string, [saphir, topaze, amethyst]: number[]) => {
      const card = AllPossibleCards.find(c => c.id === cardId)!;
      return RuleLetters.slice(0, card.rules.length)
        .filter(rule => matchesRule({ saphir, topaze, amethyst } as Combination, cardId, rule))
        .join('');
    };

    it.each([
      ['M_value_topaze_vs3', [1, 2, 5], 'A'],
      ['M_value_topaze_vs3', [1, 3, 5], 'B'],
      ['M_value_saphir_vs4', [5, 3, 5], 'C'],
      ['M_compare_topaze_amethyst', [1, 4, 2], 'C'],
      ['M_sum_vs8', [1, 3, 4], 'B'],
      ['M_count_even', [2, 4, 5], 'C'],
      ['M_count_3', [3, 3, 3], ''],
      ['M_count_3', [3, 1, 3], 'C'],
      ['M_repeats', [2, 2, 2], 'A'],
      ['M_repeats', [2, 2, 1], 'B'],
      ['M_order', [5, 3, 1], 'B'],
      ['M_order', [1, 1, 2], 'C'],
      ['M_which_smallest', [1, 1, 2], ''],
      ['M_which_smallest', [3, 1, 2], 'B'],
      ['M_which_largest', [1, 1, 2], 'C'],
      ['M_which_extremum', [1, 1, 2], 'ABF'],
      ['M_which_parity', [2, 3, 4], 'ACE'],
      ['M_which_eq3', [3, 3, 1], 'AB'],
      ['M_which_lt3', [2, 3, 1], 'AC'],
      ['M_which_gt1', [2, 1, 3], 'AC'],
      ['M_which_vs3', [1, 3, 5], 'AF'],
      ['M_which_compare_saphir', [2, 2, 1], 'BF'],
      ['M_which_compare_topaze', [2, 1, 1], 'AE'],
      ['M_pair_sum_6', [5, 1, 5], 'AB'],
      ['M_sum_multiple', [5, 5, 5], 'AC'],
    ])('%s with %j matches rules "%s"', (cardId, combination, expected) => {
      expect(matchingRules(cardId, combination)).toBe(expected);
    });

    it('never has a rule that is always true, always false or a copy of another', () => {
      for (const card of AllPossibleCards) {
        const patterns = card.rules.map((_, i) =>
          AllCombinations.map(c => Number(matchesRule(c, card.id, RuleLetters[i]))).join(''));
        expect(new Set(patterns).size, card.id).toBe(card.rules.length);
        patterns.forEach(pattern => {
          expect(pattern, card.id).toContain('0');
          expect(pattern, card.id).toContain('1');
        });
      }
    });
  });
});
