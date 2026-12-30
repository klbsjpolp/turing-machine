import React from 'react';
import { colorConfig } from './gameTypes';

const colors = Object.values(colorConfig);
const colorNames = new RegExp(`(${colors.map(color => color.name).join('|')})`, 'g');

/** Shows the color names of a rule in their color, each with its symbol. */
export const formatRuleWithColors = (rule: string): React.ReactNode[] =>
  rule.split(colorNames).filter(part => part !== '').map((part, index) => {
    const color = colors.find(({ name }) => name === part);
    return color
      ? <span key={index} className={`${color.textClass} color-name`} data-symbol={color.symbol}>{part}</span>
      : <React.Fragment key={index}>{part}</React.Fragment>;
  });
