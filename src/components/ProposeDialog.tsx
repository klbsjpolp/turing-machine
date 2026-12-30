import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Color, Colors, Combination, Digit } from '@/lib/gameTypes';
import { ColorPanel } from './ColorPanel';

interface ProposeDialogProps {
  /** Where the choice starts. It is separate from the combination locked for this round's analyses. */
  initial: Combination;
  onPropose: (solution: Combination) => void;
  onClose: () => void;
}

export const ProposeDialog: React.FC<ProposeDialogProps> = ({ initial, onPropose, onClose }) => {
  const [solution, setSolution] = useState(initial);
  const selectDigit = (color: Color, digit: Digit) => setSolution(previous => ({ ...previous, [color]: digit }));

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogTitle className="paper-panel-title">Proposer la combinaison</DialogTitle>
        <DialogDescription>Une erreur coûte cette manche et la suivante.</DialogDescription>
        <div className="space-y-3">
          {Colors.map(color => (
            <ColorPanel key={color} color={color} selectedDigit={solution[color]} onDigitSelect={selectDigit} />
          ))}
        </div>
        <div className="flex gap-4">
          <Button variant="ink" size="ink" onClick={() => onPropose(solution)} className="flex-1">Valider</Button>
          <Button variant="ink" size="ink" onClick={onClose} className="flex-1">Annuler</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
