import fs from 'node:fs';

import type { ClassificationFolder } from '../../../plugins/piecemaker-tabular-review/src/shared.js';

import { text } from './bundle.js';
import { normalizeArborescence, ontologyErrors, ontologyFile } from './ontology.js';
import { readArborescence } from './sealed.js';

export type OntologyProposal = { arborescence?: ClassificationFolder[]; motif: string; date: string };
export type ProposalPart = 'arborescence';

export const proposalFile = (): string => ontologyFile().replace(/\.json$/, '.proposition.json');

function readJson(filePath: string): unknown {
  return fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^﻿/, '')) : undefined;
}

function writeProposal(value: object): void {
  const filePath = proposalFile();
  const temporary = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(temporary, filePath);
}

export function readProposal(): OntologyProposal | null {
  try {
    const stored = readJson(proposalFile()) as Record<string, unknown> | undefined;
    if (!stored || stored.arborescence === undefined) return null;
    return { arborescence: normalizeArborescence(stored.arborescence), motif: text(stored.motif), date: text(stored.date) };
  } catch {
    return null;
  }
}

function agentProposal(value: unknown, reason: unknown) {
  if (!value || typeof value !== 'object' || !('arborescence' in value) || !Array.isArray(value.arborescence)) {
    throw new TypeError('Use {"arborescence":[{"nom":"Example"}]} for ontology.');
  }
  const extra = Object.keys(value).find(key => key !== 'arborescence');
  if (extra !== undefined) throw new TypeError(`Remove ontology.${extra}.`);
  if (reason !== undefined && (typeof reason !== 'string' || reason.length > 1000)) {
    throw new TypeError('Use up to 1000 characters for reason.');
  }
  if (!value.arborescence.length || value.arborescence.length > 30) throw new TypeError('Give 1 to 30 folders in ontology.arborescence.');
  const arborescence = value.arborescence.map((folder, index) => {
    if (!folder || typeof folder.nom !== 'string') throw new TypeError(`Set nom to a string for folder ${index + 1}.`);
    const key = Object.keys(folder).find(key => !['nom', 'explication', 'type'].includes(key) || typeof folder[key] !== 'string');
    if (key !== undefined) throw new TypeError(`Remove ${key} from folder ${index + 1}.`);
    return { name: folder.nom, explanation: folder.explication, type: folder.type };
  });
  return { arborescence, motif: reason };
}

export function proposeOntology(_projectPath: string, value: unknown, english = false, reason?: unknown): OntologyProposal {
  if (english) value = agentProposal(value, reason);
  const errors = ontologyErrors(value);
  if (english && errors.length) throw new TypeError('Use unique folder paths and valid document types.');
  if (errors.length) throw new TypeError(errors.join('\n'));
  const supplied = value as { arborescence: unknown; motif?: unknown };
  const arborescence = normalizeArborescence(supplied.arborescence);
  const proposal: OntologyProposal = {
    ...(JSON.stringify(arborescence) !== JSON.stringify(readArborescence()) ? { arborescence } : {}),
    motif: text(supplied.motif ?? readProposal()?.motif),
    date: new Date().toISOString(),
  };
  if (proposal.arborescence) writeProposal(proposal);
  else dropProposal();
  return proposal;
}

export function dropProposal(_part?: ProposalPart): void {
  fs.rmSync(proposalFile(), { force: true });
}

export function storedOntologyErrors(): Array<{ fiche: string; erreur: string }> {
  return [ontologyFile(), proposalFile()].flatMap((filePath) => {
    const fiche = `~/.piecemaker/${filePath.split(/[\\/]/).pop()}`;
    try {
      const stored = readJson(filePath);
      return stored === undefined ? [] : ontologyErrors(stored, true).map((erreur) => ({ fiche, erreur }));
    } catch (error) {
      return [{ fiche, erreur: `JSON illisible : ${error instanceof Error ? error.message : String(error)}` }];
    }
  });
}
