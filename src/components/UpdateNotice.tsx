import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { startup, useUpdateReady } from '@/lib/updates';

interface UpdateNoticeProps {
  disabled: boolean;
  /** Whether the game in progress would be lost by a reload. */
  saveFailed: boolean;
  onUpdate: () => void;
}

/** Offers a waiting update, or says that one was just installed. */
export const UpdateNotice: React.FC<UpdateNoticeProps> = ({ disabled, saveFailed, onUpdate }) => {
  const updateReady = useUpdateReady();
  const [showUpdated, setShowUpdated] = useState(startup.updated);

  const dismiss = () => {
    setShowUpdated(false);
    document.querySelector('main')?.focus({ preventScroll: true }); // The focused button disappears
  };

  let text = '';
  if (saveFailed) text = "Votre partie ne peut pas être sauvegardée ici. Terminez-la avant de mettre à jour.";
  else if (updateReady) text = 'Une nouvelle version est prête. Votre partie sera conservée.';
  else if (showUpdated) text = 'Le jeu a été mis à jour.';

  return (
    <div className={text && 'paper-panel p-2! flex items-center justify-between gap-3 mb-3 text-sm'}>
      {/* Always present, since screen readers only announce changes inside an existing status */}
      <p role="status">{text}</p>
      {updateReady ? (
        <Button variant="ink" size="ink" className="shrink-0" disabled={disabled} onClick={onUpdate}>Mettre à jour</Button>
      ) : showUpdated && (
        <Button variant="ink" size="ink" className="shrink-0" onClick={dismiss}>OK</Button>
      )}
    </div>
  );
};
