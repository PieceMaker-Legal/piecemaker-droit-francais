import { X } from 'lucide-react';

import { Button } from '@/shared/ui';

import type { SpreadsheetNoteSourceResult } from '../../../shared/piecemaker/docx-spreadsheet-source';

type Props = { result: SpreadsheetNoteSourceResult; onClose: () => void };

export function SpreadsheetNoteSource({ result, onClose }: Props) {
  const status = result.status === 'verified'
    ? 'Valeurs lues dans la version citée.'
    : result.status === 'stale'
      ? 'La version du classeur a changé.'
      : 'Feuille, cellule ou valeur mémorisée indisponible.';

  return <aside aria-label="Cellules citées" className="flex h-full min-w-0 flex-col bg-background text-foreground">
    <header className="flex items-center gap-2 border-b border-border p-3">
      <h2 className="min-w-0 flex-1 truncate text-sm font-medium" title={result.reference}>{result.reference}</h2>
      <Button variant="ghost" size="icon" aria-label="Fermer le classeur" onClick={onClose}><X className="h-4 w-4" /></Button>
    </header>
    <p role="status" className="px-4 py-2 text-sm">{status}</p>
    <p className="px-4 pb-2 text-xs text-muted-foreground">Feuille {result.sheet} · {result.range}</p>
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <table className="w-full border-collapse text-sm">
        <thead><tr><th scope="col" className="border border-border p-2 text-left">Cellule</th><th scope="col" className="border border-border p-2 text-left">Valeur mémorisée</th></tr></thead>
        <tbody>{result.cells.map((cell) => <tr key={cell.address}>
          <th scope="row" className="border border-border p-2 text-left font-mono">{cell.address}</th>
          <td className="border border-border p-2">{cell.value ?? '—'}{cell.formula && cell.value !== null ? ' · formule enregistrée' : ''}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </aside>;
}
