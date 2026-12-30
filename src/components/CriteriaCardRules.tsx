import React from 'react';
import { GitCommitHorizontal } from 'lucide-react';
import { RuleLetter, RuleLetters } from '@/lib/gameTypes';
import { formatRuleWithColors } from '@/lib/formatRules';

interface CriteriaCardRulesProps {
  rules: string[];
  isCrossedOut: (rule: RuleLetter) => boolean;
  /** When given, each rule is a button that crosses it out. */
  onToggleRule?: (rule: RuleLetter) => void;
}

// A click on the card starts an analysis, so clicks among the rules must not reach it.
export const CriteriaCardRules: React.FC<CriteriaCardRulesProps> = ({ rules, isCrossedOut, onToggleRule }) => (
  <div className="punch-card-body" onClick={onToggleRule && (event => event.stopPropagation())}>
    {rules.map((text, index) => {
      const letter = RuleLetters[index];
      const crossedOut = isCrossedOut(letter);
      const ruleText = (
        <span className={`punch-rule-text ${crossedOut ? 'line-through opacity-50' : ''}`}>
          {formatRuleWithColors(text)}
        </span>
      );
      return (
        <React.Fragment key={letter}>
          {index === 1 && rules.length === 2 && (
            <div className="punch-divider">
              <GitCommitHorizontal size={16} className="opacity-50" />
              <span>OU</span>
              <GitCommitHorizontal size={16} className="opacity-50" />
            </div>
          )}
          {onToggleRule ? (
            <button
              type="button"
              className="punch-row punch-rule-toggle"
              aria-label={`Écarter la règle ${letter} : ${text}`}
              aria-pressed={crossedOut}
              onClick={() => onToggleRule(letter)}
            >
              <span className="punch-rule-letter">{letter}</span>
              {ruleText}
            </button>
          ) : (
            <div className="punch-row">
              <span>{letter}:</span>
              {ruleText}
            </div>
          )}
        </React.Fragment>
      );
    })}
  </div>
);
