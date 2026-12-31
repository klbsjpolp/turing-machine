import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { reloadToUpdate, startup, useUpdateReady } from '@/lib/updates';

/** Offers a waiting update, or says that one was just installed. */
export const UpdateNotice: React.FC<{ disabled: boolean }> = ({ disabled }) => {
  const updateReady = useUpdateReady();
  const [showUpdated, setShowUpdated] = useState(startup.updated);
  if (!updateReady && !showUpdated) return null;

  return (
    <div role="status" className="paper-panel p-2! flex items-center justify-between gap-3 mb-3 text-sm">
      {updateReady ? (
        <>
          <p>Une nouvelle version est prête. Votre partie sera conservée.</p>
          <Button variant="ink" size="ink" className="shrink-0" disabled={disabled} onClick={() => reloadToUpdate()}>
            Mettre à jour
          </Button>
        </>
      ) : (
        <>
          <p>Le jeu a été mis à jour.</p>
          <Button variant="ink" size="ink" className="shrink-0" onClick={() => setShowUpdated(false)}>OK</Button>
        </>
      )}
    </div>
  );
};
