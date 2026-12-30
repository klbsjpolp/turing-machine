import React from 'react';
import { CriteriaCard, EliminatedRules, RuleLetter } from '@/lib/gameTypes';
import { CheckCircle, XCircle, Circle } from 'lucide-react';
import { CriteriaCardRules } from './CriteriaCardRules';
import { formatRuleWithColors } from '@/lib/formatRules';

interface CriteriaCardComponentProps {
  card: CriteriaCard;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  eliminatedRules: EliminatedRules;
  onToggleRule: (rule: RuleLetter) => void;
}

export const CriteriaCardComponent: React.FC<CriteriaCardComponentProps> = ({
  card,
  isAnalyzing,
  onAnalyze,
  eliminatedRules,
  onToggleRule,
}) => {
  const getResultIcon = () => {
    if (card.testResult === 'success') {
      return <CheckCircle className="text-green-800" size={24} />;
    } else if (card.testResult === 'failure') {
      return <XCircle className="text-red-800" size={24} />;
    } else {
      return <Circle className="text-amber-900 opacity-50" size={24} />;
    }
  };

  const used = card.testResult !== null;

  return (
    <div className="punch-card-container">
      <div className="punch-card-backdrop-walls" />
      <div className="punch-card-backdrop-wall-top" />
      <div className="punch-card-backdrop-back" />
      <div className="punch-card-overflow-handler">
        <div
          onClick={onAnalyze}
          className={`punch-card ${isAnalyzing ? 'analyzing' : ''} ${used ? 'used' : ''}`}
        >
          <div className="punch-card-header">
            <h3 className="font-bold truncate">
              {formatRuleWithColors(card.name)}
            </h3>
            <div className="punch-card-result">
              {getResultIcon()}
            </div>
          </div>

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
