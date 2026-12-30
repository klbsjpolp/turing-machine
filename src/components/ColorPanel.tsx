import React from 'react';
import { Color, colorConfig, Digit, Digits } from '@/lib/gameTypes';
import { playClick } from '@/lib/sound';

interface ColorPanelProps {
  color: Color;
  selectedDigit: Digit;
  onDigitSelect: (color: Color, digit: Digit) => void;
  disabled?: boolean;
  impossibleNumbers?: ReadonlySet<Digit>;
  onToggleImpossible?: (color: Color, digit: Digit) => void;
}

const NONE: ReadonlySet<Digit> = new Set();

export const ColorPanel: React.FC<ColorPanelProps> = ({
  color,
  selectedDigit,
  onDigitSelect,
  disabled,
  impossibleNumbers = NONE,
  onToggleImpossible,
}) => {
  const { name, symbol, panelClass, textClass } = colorConfig[color];

  const handleDigitClick = (digit: Digit) => {
    if (digit === selectedDigit) return;
    playClick();
    onDigitSelect(color, digit);
  };

  return (
    <div role="group" aria-label={name} className={`flex items-center gap-1 p-2 rounded-lg border-2 ${panelClass}`}>
      <h3 className={`w-18 shrink-0 text-xs font-bold text-center ${textClass}`}>
        <span className="block text-xl leading-none" aria-hidden>{symbol}</span>
        {name}
      </h3>
      <div className="flex flex-1 justify-around">
        {Digits.map(digit => {
          const isSelected = digit === selectedDigit;
          const isImpossible = impossibleNumbers.has(digit);

          return (
            <div key={digit} className="flex flex-col items-center flex-1 max-w-12">
              <button
                type="button"
                disabled={disabled || isImpossible}
                aria-label={`${name} ${digit}`}
                aria-pressed={isSelected}
                className={`digit-selector ${isSelected ? 'selected' : ''} ${isImpossible ? '' : 'possible'}`}
                onClick={() => handleDigitClick(digit)}
                title={isImpossible ? 'Chiffre marqué comme impossible' : undefined}
              >
                <span className="digit-value"><span className="styled-x"></span>{digit}</span>
                <span className="digit-rail"></span>
              </button>
              {onToggleImpossible && (
                <button
                  type="button"
                  className="toggle-impossible-btn"
                  aria-label={`Marquer ${name} ${digit} comme impossible`}
                  aria-pressed={isImpossible}
                  onClick={() => onToggleImpossible(color, digit)}
                >
                  <span aria-hidden>✗</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
