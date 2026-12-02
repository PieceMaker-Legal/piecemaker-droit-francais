import { constants, copyFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

import type { Deliverable } from './types.js';

type Etat = { revision: number; threads: { id: string }[]; deliverables: Deliverable[] };
type Conflit = { cle: string; ids: string[]; raisons: string[] };

export function planLivrables(etat: Etat) {
  const fils = new Set(etat.threads.map(thread => thread.id));
  const preserves: { id: string; raison: string }[] = [];
  const groupes = new Map<string, Deliverable[]>();
  for (const row of etat.deliverables) {
    const raison = !row.ref.trim() ? 'référence vide' : row.threadId !== null && !fils.has(row.threadId) ? 'fil absent' : null;
    if (raison) {
      preserves.push({ id: row.id, raison });
      continue;
    }
    const cle = JSON.stringify([row.threadId, row.kind, row.ref]);
    groupes.set(cle, [...groupes.get(cle) ?? [], row]);
  }
  const fusions: { cle: string; garde: string; retires: string[] }[] = [];
  const conflits: Conflit[] = [];
  const remplacements = new Map<string, Deliverable | null>();
  for (const [cle, rows] of groupes) {
    if (rows.length < 2) continue;
    const raisons = [
      ...new Set(rows.map(row => row.state)).size > 1 ? ['états différents'] : [],
      ...new Set(rows.map(row => row.title)).size > 1 ? ['titres différents'] : [],
      ...new Set(rows.map(row => row.version ?? '')).size > 1 ? ['versions différentes'] : [],
    ];
    if (raisons.length) {
      conflits.push({ cle, ids: rows.map(row => row.id), raisons });
      continue;
    }
    const [garde, ...retires] = rows;
    const updatedAt = rows.reduce((latest, row) => row.updatedAt > latest ? row.updatedAt : latest, '');
    fusions.push({ cle, garde: garde.id, retires: retires.map(row => row.id) });
    remplacements.set(garde.id, { ...garde, updatedAt });
    for (const row of retires) remplacements.set(row.id, null);
  }
  const deliverables = etat.deliverables.flatMap(row => {
    if (!remplacements.has(row.id)) return [row];
    const next = remplacements.get(row.id);
    return next ? [next] : [];
  });
  return { avant: etat.deliverables.length, apres: deliverables.length, fusions, conflits, preserves, deliverables };
}

export function migrerLivrables(file: string, { appliquer }: { appliquer: boolean }) {
  const etat = JSON.parse(readFileSync(file, 'utf8')) as Etat & Record<string, unknown>;
  const { deliverables, ...rapport } = planLivrables(etat);
  if (!appliquer || rapport.fusions.length === 0) return { ...rapport, appliqué: false, sauvegarde: null };
  const sauvegarde = `${file}.avant-l05-r${etat.revision}`;
  copyFileSync(file, sauvegarde, constants.COPYFILE_EXCL);
  writeFileSync(`${file}.tmp`, JSON.stringify({ ...etat, deliverables, revision: etat.revision + 1 }, null, 2), { mode: 0o600 });
  renameSync(`${file}.tmp`, file);
  return { ...rapport, appliqué: true, sauvegarde };
}
