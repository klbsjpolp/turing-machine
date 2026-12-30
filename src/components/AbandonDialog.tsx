import React from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface AbandonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export const AbandonDialog: React.FC<AbandonDialogProps> = ({ open, onOpenChange, onConfirm }) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <AlertDialogTitle className="paper-panel-title">Arrêter la machine ?</AlertDialogTitle>
      <AlertDialogDescription>
        La solution sera révélée et la partie comptera comme une défaite.
      </AlertDialogDescription>
      <div className="flex gap-4">
        <AlertDialogCancel className="flex-1">Continuer la partie</AlertDialogCancel>
        <AlertDialogAction className="destructive flex-1" onClick={onConfirm}>Révéler la solution</AlertDialogAction>
      </div>
    </AlertDialogContent>
  </AlertDialog>
);
