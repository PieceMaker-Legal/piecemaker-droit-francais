import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { createSourceConnectors } from '../../source-connectors.js';
import { viewGet } from '../../vendor/mcp/features/vue-dossier.mjs';
import { bundleRoot } from '../bundle.js';
import { versionFamilies } from '../faits.js';
import { createOkfBackend, premiseDate } from '../index.js';

process.env.PIECEMAKER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'okf-home-'));

const PIECES: Record<string, string> = {
  contrat: 'Contrat entre Jean Dupont, ci-après le Prestataire, et la Société Exemple SAS. Article 5. Le prix est de 1.000 euros. Signé par les deux parties le 1er mars 2026.',
  projet: 'Projet de contrat, non signé. Le prix est de 900 euros.',
  avenant: 'L’article 5 du Contrat est remplacé. Le prix est porté à 1.200 euros. Signé par les deux parties le 2 avril 2026.',
  courrier: 'Courrier du 5 mai 2026.',
};
const FACTS: Record<string, string> = {
  contrat: '- statut | signé | « Signé par les deux parties »\n- partie | Jean Dupont, prestataire | « Jean Dupont, ci-après le Prestataire »\n- clause | art. 5 prix : 1.000 € | « Le prix est de 1.000 euros »',
  projet: '- statut | projet | « Projet de contrat, non signé »\n- version de | [Contrat](../documents/contrat.md) | « Projet de contrat »',
  avenant: '- statut | signé | « Signé par les deux parties »\n- modifie | [Contrat](../documents/contrat.md) art. 5 | « L’article 5 du Contrat est remplacé »\n- événement | 2026-04-02 Signature de l’avenant | « le 2 avril 2026 »',
};

function write(root: string, file: string, content: string) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), content);
}

function dossier() {
  const projectPath = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'okf-faits-')));
  const root = bundleRoot(projectPath);
  write(root, 'index.md', '---\nokf_version: "0.3"\n---\n\n# Dossier\n\n- [Documents](documents/index.md)\n');
  write(root, 'documents/index.md', `# Documents\n\n${Object.keys(PIECES).map((name) => `- [${name}](${name}.md)`).join('\n')}\n`);
  for (const [name, content] of Object.entries(PIECES)) {
    write(projectPath, `Pièces/${name}.md`, content);
    write(root, `documents/${name}.md`, `---\ntype: Document\ntitle: ${name}\ndescription: Pièce.\nresource: "/Pièces/${name}.md"\n---\n\n# ${name}\n`);
  }
  for (const [name, content] of Object.entries(FACTS)) facts(root, name, content);
  const project = { project_id: 'p', project_path: projectPath };
  const okf = createOkfBackend({
    projects: { getProjectById: () => project, getProjectPath: () => project },
    snapshot: (projectId) => ({ projectId, nodes: [], links: [], mappings: [], citations: [] }) as never,
    skillRoot: path.resolve(import.meta.dirname, '..', '..', 'vendor', 'skills', 'okf'),
    python: () => 'python3', sources: createSourceConnectors(), isLoopback: () => true,
  });
  return { projectPath, root, okf };
}

function facts(root: string, name: string, lines: string) {
  write(root, `faits/${name}.md`, `---\ntype: Faits\nresource: "/Pièces/${name}.md"\n---\n${lines}\n`);
}

test('des fiches exactes passent la vérification et donnent la vue du dossier', async () => {
  const { projectPath, root, okf } = dossier();
  const report = await okf.verify('p');
  assert.deepEqual([report.erreurs, report.lints], [[], []]);
  const view = fs.readFileSync(path.join(root, 'dossier.md'), 'utf8');
  assert.match(view, /description: 4 pièce\(s\), 3 avec fiche\./);
  assert.match(view, /- F2 fait foi, pas F3/);
  assert.match(view, /## Modifications\n\n- F1 → F2 art\. 5/);
  assert.match(view, /- 2026-04-02 Signature de l’avenant \(F1\)/);
  assert.match(view, /## Pièces sans fiche\n\n- courrier/);
  assert.deepEqual(premiseDate(projectPath, 'Signature de l’avenant'), { date: '2026-04-02', intitule: 'Signature de l’avenant', preuve: [{ piece: 'Pièces/avenant.md', citation: 'le 2 avril 2026' }] });
});

test('la vue signale une modification issue d’un projet ou sans signature relevée', async () => {
  const { root, okf } = dossier();
  const change = '- modifie | [Contrat](../documents/contrat.md) art. 5 | « L’article 5 du Contrat est remplacé »';
  facts(root, 'projet', '- statut | projet | « Projet de contrat, non signé »\n- remplace | [Contrat](../documents/contrat.md) | « Projet de contrat »');
  facts(root, 'avenant', change);
  await okf.verify('p');
  const view = fs.readFileSync(path.join(root, 'dossier.md'), 'utf8');
  assert.match(view, /→ F\d art\. 5 \(signature non relevée\)/);
  assert.match(view, /## Remplacements\n\n- F\d → F\d \(projet\)/);
});

test('verify signale un extrait introuvable, un nombre modifié, une coupe et une ligne illisible', async () => {
  const { root, okf } = dossier();
  facts(root, 'contrat', '- clause | prix : 1000 € | « Le prix est de 1000 euros »\n- clause | délai | « sous trente jours »\n- clause | prix | « Contrat … 1.000 euros »\n- lien inventé | x | « Contrat »\n- événement | mars Signature | « Contrat »');
  const errors = (await okf.verify('p')).erreurs;
  assert.deepEqual(errors.map(({ fiche, erreur }) => [fiche, erreur.split(' : ')[0]]), [
    ['faits/contrat.md', 'ligne illisible'], ['faits/contrat.md', 'ligne illisible'],
    ['faits/contrat.md', 'extrait introuvable dans la pièce'], ['faits/contrat.md', 'extrait introuvable dans la pièce'], ['faits/contrat.md', 'extrait coupé'],
  ]);
  const english = await okf.verify('p', true);
  assert.equal(english.erreurs.length, 5);
  assert.match(english.resume, /5 error\(s\)/);
});

test('la version qui fait foi reste indéterminée sans signature unique', () => {
  const fact = (kind: string, text: string, target = '') => ({ kind, text, quote: 'x', target, date: '' });
  const [a, b] = ['/documents/a.md', '/documents/b.md'];
  const family = (first: string[], replaces = false) => versionFamilies([
    { id: a, facts: [...first.map((status) => fact('statut', status)), fact('version de', 'B', b), ...(replaces ? [fact('remplace', 'B', b)] : [])] },
    { id: b, facts: [fact('statut', 'signé')] },
  ])[0].controlling;
  assert.equal(family([]), b);
  assert.equal(family(['signé']), '');
  assert.equal(family(['signé'], true), a);
  assert.deepEqual(versionFamilies([{ id: a, facts: [] }]), []);
});

test('l’interface et le MCP lisent les mêmes faits', async () => {
  const { projectPath, okf } = dossier();
  const fiches = okf.read('p').fiches;
  assert.ok(fiches.every((fiche) => fiche.lof === 'Document'));
  const avenant = fiches.find((fiche) => fiche.title === 'avenant')!;
  assert.deepEqual(avenant.relations.map(({ relation, target, citation }) => [relation, target, citation]), [['modifie', '/documents/contrat.md', 'L’article 5 du Contrat est remplacé']]);
  assert.deepEqual(avenant.faits.map((fait) => fait.genre), ['statut', 'événement']);
  assert.match(String(viewGet(projectPath, ['okf', 'dossier.md'])?.data.body), /fait foi/);
  assert.match(String(viewGet(projectPath, ['okf', 'faits~contrat.md'])?.data.body), /1\.000 €/);
  assert.ok(viewGet(projectPath, ['okf', Buffer.from('faits/contrat.md').toString('base64url')]));
});
