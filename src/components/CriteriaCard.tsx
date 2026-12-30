import React from 'react';
import { CriteriaCard, EliminatedRules, RuleLetter } from '@/lib/gameTypes';
import { CheckCircle, XCircle, Zap } from 'lucide-react';
import { CriteriaCardRules } from './CriteriaCardRules';
import { formatRuleWithColors } from '@/lib/formatRules';

interface CriteriaCardComponentProps {
  card: CriteriaCard;
  isAnalyzing: boolean;
  /** False when the round has no analysis left, or while another card is analyzed. */
  canAnalyze: boolean;
  onAnalyze: () => void;
  eliminatedRules: EliminatedRules;
  onToggleRule: (rule: RuleLetter) => void;
}

export const CriteriaCardComponent: React.FC<CriteriaCardComponentProps> = ({
  card,
  isAnalyzing,
  canAnalyze,
  onAnalyze,
  eliminatedRules,
  onToggleRule,
}) => {
  const used = card.testResult !== null;

  return (
    <div className="punch-card-container mb-4 break-inside-avoid">
      <div className="punch-card-backdrop-walls" />
      <div className="punch-card-backdrop-wall-top" />
      <div className="punch-card-backdrop-back" />
      <div className="punch-card-overflow-handler">
        {/* The whole card reacts to a pointer. For the keyboard, the click of the title button bubbles up to here. */}
        <div
          onClick={onAnalyze}
          className={`punch-card ${isAnalyzing ? 'analyzing' : ''} ${used ? 'used' : ''}`}
        >
          <h3 className="punch-card-header font-bold">
            <button type="button" className="punch-card-analyze" aria-disabled={used || !canAnalyze}>
              <span>{formatRuleWithColors(card.name)}</span>
              {card.testResult === 'success' ? (
                <CheckCircle className="shrink-0 text-green-800" size={24} role="img" aria-label="Bonne règle respectée" />
              ) : card.testResult === 'failure' ? (
                <XCircle className="shrink-0 text-red-800" size={24} role="img" aria-label="Bonne règle non respectée" />
              ) : (
                <span className="punch-card-action"><Zap size={14} aria-hidden /> Analyser</span>
              )}
            </button>
          </h3>

          <CriteriaCardRules
            rules={card.rules}
            isCrossedOut={rule => eliminatedRules.has(`${card.id}:${rule}`)}
            onToggleRule={onToggleRule}
          />

          <div className="punch-card-footer">
            <div className="hole"></div>
            <div className="hole"></div>
            <div className="hole"></div>
            <div className="hole"></div>
            <div className="hole"></div>
          </div>
        </div>
      </div>
    </div>
  );
};
