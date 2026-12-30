import React from 'react';
import { GitCommitHorizontal } from 'lucide-react';
import { RuleLetter, RuleLetters } from '@/lib/gameTypes';
import { formatRuleWithColors } from '@/lib/formatRules';

interface CriteriaCardRulesProps {
  rules: string[];
  isCrossedOut: (rule: RuleLetter) => boolean;
  /** When given, each letter is a button that crosses out its rule. */
  onToggleRule?: (rule: RuleLetter) => void;
}

export const CriteriaCardRules: React.FC<CriteriaCardRulesProps> = ({ rules, isCrossedOut, onToggleRule }) => (
  <div className="punch-card-body">
    {rules.map((text, index) => {
      const letter = RuleLetters[index];
      const crossedOut = isCrossedOut(letter);
      return (
        <React.Fragment key={letter}>
          {index === 1 && rules.length === 2 && (
            <div className="punch-divider">
              <GitCommitHorizontal size={16} className="opacity-50" />
              <span>OU</span>
              <GitCommitHorizontal size={16} className="opacity-50" />
            </div>
          )}
          <div className="punch-row">
            {onToggleRule ? (
              <button
                type="button"
                className="punch-rule-letter"
                aria-label={`Écarter la règle ${letter}`}
                aria-pressed={crossedOut}
                onClick={event => {
                  event.stopPropagation(); // A click on the card itself starts an analysis
                  onToggleRule(letter);
                }}
              >
                {letter}
              </button>
            ) : (
              <span>{letter}:</span>
            )}
            <p className={`inline ${crossedOut ? 'line-through opacity-50' : ''}`}>
              {formatRuleWithColors(text)}
            </p>
          </div>
        </React.Fragment>
      );
    })}
  </div>
);
