import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { difficultyNames } from '@/lib/gameLogic';
import { Difficulty } from '@/lib/gameTypes';
import { GameResult, getLevelStats, getStreaks } from '@/lib/stats';
import { isTelemetryEnabled } from '@/lib/telemetry';
import { versionLabel } from '@/lib/updates';

interface StatsDialogProps {
  results: GameResult[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const levels = Object.keys(difficultyNames) as Difficulty[];
const formatAverage = (value: number | null) =>
  value === null ? '–' : value.toLocaleString('fr-CA', { maximumFractionDigits: 1 });

export const StatsDialog: React.FC<StatsDialogProps> = ({ results, open, onOpenChange }) => {
  const total = getLevelStats(results);
  const streaks = getStreaks(results);
  const summary = [
    ['Parties', total.played],
    ['Victoires', total.played ? `${Math.round(total.won / total.played * 100)} %` : '–'],
    ['Série', streaks.current],
    ['Record', streaks.best],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="paper-panel-title">Statistiques</DialogTitle>
        <DialogDescription>
          {results.length === 0
            ? 'Terminez une partie pour voir vos résultats ici.'
            : "Moyenne et meilleur nombre d'analyses par victoire. Un casse-tête compte une seule fois."}
          {' '}
          {isTelemetryEnabled
            ? "Un résumé de chaque partie, sans donnée qui vous identifie, est envoyé pour ajuster les niveaux."
            : 'Les résultats restent sur cet appareil.'}
        </DialogDescription>
        <dl className="grid grid-cols-4 gap-2 text-center">
          {summary.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs">{label}</dt>
              <dd className="text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <table className="w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b-2 border-dashed border-amber-800/30">
              <th scope="col" className="py-2 text-left">Niveau</th>
              <th scope="col">Gagnées</th>
              <th scope="col">Moyenne</th>
              <th scope="col">Meilleur</th>
            </tr>
          </thead>
          <tbody>
            {levels.map(level => {
              const stats = getLevelStats(results.filter(result => result.difficulty === level));
              return (
                <tr key={level} className="text-center">
                  <th scope="row" className="py-1.5 text-left">{difficultyNames[level]}</th>
                  <td>{stats.won} / {stats.played}</td>
                  <td>{formatAverage(stats.averageAnalyses)}</td>
                  <td>{stats.bestAnalyses ?? '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-xs text-center">{versionLabel}</p>
      </DialogContent>
    </Dialog>
  );
};
