import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { intentByFeature } from './contracts.mjs';

const PIECEMAKER_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const REGISTRY = path.join(PIECEMAKER_ROOT, 'vendor', 'piecemaker-plugin', 'herisson.json');

export const CATALOGUE = JSON.parse(fs.readFileSync(REGISTRY, 'utf8')).catalogue;

const skillFolder = (skill) => path.join(PIECEMAKER_ROOT, skill.chemin);

function skillName(skill) {
  const match = /^name:\s*(.+)$/m.exec(fs.readFileSync(path.join(skillFolder(skill), 'SKILL.md'), 'utf8'));
  return match ? match[1].trim() : path.basename(skill.chemin);
}

export function featureNamed(name) {
  const feature = CATALOGUE.find((entry) => entry.nom === name);
  if (!feature) throw new Error(`Unknown feature "${name}". Features: ${CATALOGUE.map((entry) => entry.nom).join(', ')}.`);
  return feature;
}

export function listFeatures() {
  return CATALOGUE.map(({ nom: name, titre: title, description }) => ({
    name, title, description,
    next: `features.Feature.quickstart ${JSON.stringify({ intent: intentByFeature.get(name) })}`,
  }));
}

export function readFeature(name) {
  const feature = featureNamed(name);
  return {
    name: feature.nom,
    title: feature.titre,
    description: feature.description,
    tab: feature.volet,
    start: feature.demarrage ?? [],
    commands: (feature.commandes ?? []).map((command) => ({ name: command.nom, role: command.role, parameters: Object.keys(command.parametres ?? feature.parametres ?? {}) })),
    skills: feature.skills.map((skill) => ({
      name: skillName(skill),
      references: (skill.references ?? []).map((reference) => `${skillName(skill)}/references/${reference}`),
    })),
  };
}

export function referencePaths(feature) {
  return feature.skills.flatMap((skill) => skill.references.length ? skill.references : [`${skill.name}/SKILL.md`]);
}

function unknownReference(name, reference) {
  const paths = referencePaths(readFeature(name));
  return new Error(`Unknown reference "${reference}" for feature ${name}. Valid paths: ${paths.join(', ')}. Call features.Feature.read with name only to see the guide.`);
}

export function readReference(name, reference) {
  const feature = featureNamed(name);
  const [skillPart, ...rest] = String(reference || '').split('/');
  const skill = feature.skills.find((entry) => skillName(entry) === skillPart);
  const relative = rest.join('/');
  if (!skill || !relative || relative.split('/').some((segment) => segment === '..' || !segment)) throw unknownReference(name, reference);
  const file = path.join(skillFolder(skill), relative);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw unknownReference(name, reference);
  return fs.readFileSync(file, 'utf8');
}
