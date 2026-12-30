import React from 'react';
import { CriteriaCard } from '@/lib/gameTypes';
import { CriteriaCardRules } from './CriteriaCardRules';
import { formatRuleWithColors } from '@/lib/formatRules';

interface CriteriaCardSimpleComponentProps {
  card: CriteriaCard;
}

export const CriteriaCardSimpleComponent: React.FC<CriteriaCardSimpleComponentProps> = ({
  card,
}) => {
  return (
    <div className='punch-card'>
      <div className="punch-card-header">
        <h3 className="font-bold">
          {formatRuleWithColors(card.name)}
        </h3>
        <div className="punch-card-result shrink-0 pl-2 whitespace-nowrap">
          Règle {card.successRule}
        </div>
      </div>

      <CriteriaCardRules rules={card.rules} isCrossedOut={rule => rule !== card.successRule} />
    </div>
  );
};
