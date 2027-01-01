import React from 'react';
import { colorConfig } from './gameTypes';

const colors = Object.values(colorConfig);
const colorNames = new RegExp(`(${colors.map(color => color.name).join('|')})`, 'g');

/** Keeps an operator on the same line as what follows it, as in "< 8". */
const keepOperators = (rule: string) => rule.replace(/([<>=≠≤≥]) /g, '$1\u00a0');

/** Shows the color names of a rule in their color, each with its symbol. */
export const formatRuleWithColors = (rule: string): React.ReactNode[] =>
  keepOperators(rule).split(colorNames).filter(part => part !== '').map((part, index) => {
    const color = colors.find(({ name }) => name === part);
    return color
      ? <span key={index} className={`${color.textClass} color-name`} data-symbol={color.symbol}>{part}</span>
      : <React.Fragment key={index}>{part}</React.Fragment>;
  });
