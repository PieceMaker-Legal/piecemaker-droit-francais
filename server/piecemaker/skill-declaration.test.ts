import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { declareBundledSkills } from './skill-declaration.js';

const DOCX_LINKS = ['.claude/skills/docx-cli', '.cursor/skills/docx-cli', '.opencode/skills/docx-cli', '.grok/skills/docx-cli'];
const STYLE_LINKS = ['.claude/skills/style-redaction-cabinet', '.cursor/skills/style-redaction-cabinet', '.opencode/skills/style-redaction-cabinet', '.grok/skills/style-redaction-cabinet'];
const PIECEMAKER_LINKS = ['.claude/skills/Skill-PieceMaker', '.cursor/skills/Skill-PieceMaker', '.opencode/skills/Skill-PieceMaker', '.grok/skills/Skill-PieceMaker'];

function temporaryFolder() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-bundled-skills-')));
}

function skillPath(folder: string, slug: string) {
  return path.join(folder, '.agents', 'skills', slug, 'SKILL.md');
}

function assertLinked(folder: string, slug: string, links: string[]) {
  const root = fs.realpathSync(path.join(folder, '.agents', 'skills', slug));
  for (const relative of links) {
    assert.equal(fs.lstatSync(path.join(folder, relative)).isSymbolicLink(), true);
    assert.equal(fs.realpathSync(path.join(folder, relative)), root);
  }
}

test('installe docx-cli et style-redaction-cabinet dans .agents/skills et les relie aux providers', () => {
  const folder = temporaryFolder();
  declareBundledSkills(folder);
  assert.match(fs.readFileSync(skillPath(folder, 'docx-cli'), 'utf8'), /^---\nname: docx-cli\n/);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'docx-cli', 'scripts', 'bootstrap.sh')), true);
  assert.match(fs.readFileSync(skillPath(folder, 'style-redaction-cabinet'), 'utf8'), /^---\nname: style-redaction-cabinet\n/);
  assert.match(fs.readFileSync(skillPath(folder, 'Skill-PieceMaker'), 'utf8'), /^---\nname: piecemaker\n/);
  assert.match(fs.readFileSync(skillPath(folder, 'creation-artifacts'), 'utf8'), /^---\nname: creation-artifacts\n/);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'creation-artifacts', 'references', 'contrat-page.md')), true);
  assert.match(fs.readFileSync(skillPath(folder, 'catala'), 'utf8'), /^---\nname: catala\n/);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'Skill-PieceMaker', 'scripts', 'catala.mjs')), true);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'Skill-PieceMaker', 'scripts', 'pm.mjs')), true);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'Skill-PieceMaker', 'references', 'suivi.md')), true);
  const pmCli = path.join(folder, '.agents', 'skills', 'Skill-PieceMaker', 'scripts', 'pm');
  assert.equal(fs.existsSync(pmCli), true);
  assert.equal((fs.statSync(pmCli).mode & 0o111) !== 0, true);
  assertLinked(folder, 'docx-cli', DOCX_LINKS);
  assertLinked(folder, 'style-redaction-cabinet', STYLE_LINKS);
  assertLinked(folder, 'Skill-PieceMaker', PIECEMAKER_LINKS);
});

test('un second passage ne réécrit aucun fichier', () => {
  const folder = temporaryFolder();
  declareBundledSkills(folder);
  const skill = skillPath(folder, 'docx-cli');
  const marker = path.join(folder, '.piecemaker', 'bundled-skills.json');
  const old = new Date('2020-01-01T00:00:00Z');
  fs.utimesSync(skill, old, old);
  fs.utimesSync(marker, old, old);
  const before = { content: fs.readFileSync(skill, 'utf8'), mtimeMs: fs.statSync(skill).mtimeMs };
  declareBundledSkills(folder);
  assert.equal(fs.readFileSync(skill, 'utf8'), before.content);
  assert.equal(fs.statSync(skill).mtimeMs, before.mtimeMs);
  assert.equal(fs.statSync(marker).mtimeMs, old.getTime());
});

test('une copie personnelle n’est pas écrasée', () => {
  const folder = temporaryFolder();
  const skill = skillPath(folder, 'docx-cli');
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, '---\nname: docx-cli\ndescription: perso\n---\n');
  declareBundledSkills(folder);
  assert.equal(fs.readFileSync(skill, 'utf8'), '---\nname: docx-cli\ndescription: perso\n---\n');
  assert.equal(fs.existsSync(path.join(folder, '.claude', 'skills', 'docx-cli')), false);
  assert.match(fs.readFileSync(skillPath(folder, 'style-redaction-cabinet'), 'utf8'), /^---\nname: style-redaction-cabinet\n/);
});

test('une copie encore identique au dernier bundle est mise à jour', () => {
  const folder = temporaryFolder();
  const skill = skillPath(folder, 'docx-cli');
  const stale = '---\nname: docx-cli\ndescription: ancien\n---\n';
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, stale);
  const marker = path.join(folder, '.piecemaker', 'bundled-skills.json');
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, `${JSON.stringify({
    'docx-cli': { '.agents/skills/docx-cli/SKILL.md': createHash('sha256').update(stale).digest('hex') },
  }, null, 2)}\n`);
  declareBundledSkills(folder);
  const content = fs.readFileSync(skill, 'utf8');
  assert.match(content, /^---\nname: docx-cli\n/);
  assert.equal(content.includes('description: ancien'), false);
  assert.match(content, /pm docx sources/);
  assert.match(content, /docx comments add/);
  assert.ok(fs.existsSync(path.join(path.dirname(skill), 'references', 'commands.md')));
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'docx-cli', 'scripts', 'bootstrap.sh')), true);
});

function declareRetiredSkill(folder: string, content: string) {
  const skill = skillPath(folder, 'redaction-juridique');
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, content);
  fs.mkdirSync(path.join(folder, '.claude', 'skills'), { recursive: true });
  fs.symlinkSync(path.join('..', '..', '.agents', 'skills', 'redaction-juridique'), path.join(folder, '.claude', 'skills', 'redaction-juridique'), 'dir');
  const marker = path.join(folder, '.piecemaker', 'bundled-skills.json');
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, `${JSON.stringify({
    'redaction-juridique': { '.agents/skills/redaction-juridique/SKILL.md': createHash('sha256').update('---\nname: redaction-juridique\n---\n').digest('hex') },
  }, null, 2)}\n`);
  return marker;
}

test('une copie intacte de l’ancien skill est retirée', () => {
  const folder = temporaryFolder();
  const marker = declareRetiredSkill(folder, '---\nname: redaction-juridique\n---\n');
  declareBundledSkills(folder);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'redaction-juridique')), false);
  assert.equal(fs.existsSync(path.join(folder, '.claude', 'skills', 'redaction-juridique')), false);
  assert.equal('redaction-juridique' in JSON.parse(fs.readFileSync(marker, 'utf8')), false);
  assert.match(fs.readFileSync(skillPath(folder, 'style-redaction-cabinet'), 'utf8'), /^---\nname: style-redaction-cabinet\n/);
});

test('une copie modifiée de l’ancien skill est conservée', () => {
  const folder = temporaryFolder();
  const marker = declareRetiredSkill(folder, '---\nname: redaction-juridique\ndescription: perso\n---\n');
  declareBundledSkills(folder);
  assert.equal(fs.existsSync(skillPath(folder, 'redaction-juridique')), true);
  assert.equal('redaction-juridique' in JSON.parse(fs.readFileSync(marker, 'utf8')), false);
});

test('un répertoire à la place d’un lien provider est remplacé', () => {
  const folder = temporaryFolder();
  declareBundledSkills(folder);
  const link = path.join(folder, '.claude', 'skills', 'Skill-PieceMaker');
  const dest = fs.realpathSync(link);
  fs.unlinkSync(link);
  fs.cpSync(dest, link, { recursive: true });
  assert.equal(fs.lstatSync(link).isDirectory(), true);
  declareBundledSkills(folder);
  assert.equal(fs.lstatSync(link).isSymbolicLink(), true);
  assert.equal(fs.realpathSync(link), dest);
  assert.equal(fs.existsSync(path.join(folder, '.agents', 'skills', 'Skill-PieceMaker', 'scripts', 'pm')), true);
});

test('un dossier inexistant est journalisé sans lever d’erreur', (context) => {
  const warn = context.mock.method(console, 'warn', () => undefined);
  declareBundledSkills(path.join(temporaryFolder(), 'absent'));
  assert.equal(warn.mock.callCount(), 8);
});

test('un dossier en lecture seule ou un skill personnel ne sont pas journalisés à chaque démarrage', (context) => {
  const warn = context.mock.method(console, 'warn', () => undefined);
  const readOnly = temporaryFolder();
  fs.mkdirSync(path.join(readOnly, '.agents'), { mode: 0o555 });
  declareBundledSkills(readOnly);
  const personal = temporaryFolder();
  fs.mkdirSync(path.dirname(skillPath(personal, 'docx-cli')), { recursive: true });
  fs.writeFileSync(skillPath(personal, 'docx-cli'), '---\nname: docx-cli\ndescription: perso\n---\n');
  declareBundledSkills(personal);
  assert.equal(warn.mock.callCount(), 0);
});

test('un dossier provider qui est un lien vers .agents/skills ne fait pas réinstaller le skill', (context) => {
  const warn = context.mock.method(console, 'warn', () => undefined);
  const folder = temporaryFolder();
  fs.mkdirSync(path.join(folder, '.agents', 'skills'), { recursive: true });
  fs.mkdirSync(path.join(folder, '.claude'));
  fs.symlinkSync('../.agents/skills', path.join(folder, '.claude', 'skills'));
  declareBundledSkills(folder);
  assert.equal(warn.mock.callCount(), 0);
  assert.match(fs.readFileSync(skillPath(folder, 'docx-cli'), 'utf8'), /^---\nname: docx-cli\n/);
  assert.equal(fs.lstatSync(path.join(folder, '.cursor', 'skills', 'docx-cli')).isSymbolicLink(), true);
});

const AGENT_FILES = ['.claude/agents/research-maker.md', '.codex/agents/research-maker.toml', '.vibe/agents/research-maker.toml', '.opencode/agent/research-maker.md', '.grok/agents/research-maker.md'];

test('installe les sous-agents PieceMaker pour chaque assistant', () => {
  const folder = temporaryFolder();
  declareBundledSkills(folder);
  assert.match(fs.readFileSync(path.join(folder, '.claude', 'agents', 'research-maker.md'), 'utf8'), /^---\nname: research-maker\n/);
  for (const relative of AGENT_FILES) assert.equal(fs.existsSync(path.join(folder, relative)), true, relative);
  assert.match(fs.readFileSync(path.join(folder, '.codex', 'agents', 'research-maker.toml'), 'utf8'), /^name = "research-maker"/m);
  assert.match(fs.readFileSync(path.join(folder, '.vibe', 'agents', 'research-maker.toml'), 'utf8'), /^agent_type = "subagent"/m);
});

test('un sous-agent supprimé est réinstallé, un sous-agent modifié est conservé', () => {
  const folder = temporaryFolder();
  declareBundledSkills(folder);
  const removed = path.join(folder, '.codex', 'agents', 'research-maker.toml');
  const edited = path.join(folder, '.claude', 'agents', 'research-maker.md');
  fs.rmSync(removed);
  declareBundledSkills(folder);
  assert.equal(fs.existsSync(removed), true);
  fs.writeFileSync(edited, '---\nname: research-maker\ndescription: perso\n---\n');
  declareBundledSkills(folder);
  assert.equal(fs.readFileSync(edited, 'utf8'), '---\nname: research-maker\ndescription: perso\n---\n');
});

test('un sous-agent personnel préexistant n’est pas écrasé', () => {
  const folder = temporaryFolder();
  const personal = path.join(folder, '.claude', 'agents', 'research-maker.md');
  fs.mkdirSync(path.dirname(personal), { recursive: true });
  fs.writeFileSync(personal, '---\nname: research-maker\ndescription: perso\n---\n');
  declareBundledSkills(folder);
  assert.equal(fs.readFileSync(personal, 'utf8'), '---\nname: research-maker\ndescription: perso\n---\n');
  assert.equal(fs.existsSync(path.join(folder, '.codex', 'agents', 'research-maker.toml')), false);
});

test('un sous-agent retiré est supprimé, sa copie modifiée est conservée', () => {
  const folder = temporaryFolder();
  const marker = path.join(folder, '.piecemaker', 'bundled-skills.json');
  const original = '---\nname: index-maker\ndescription: retiré\n---\n';
  const kept = path.join(folder, '.claude', 'agents', 'index-maker.md');
  const removed = path.join(folder, '.codex', 'agents', 'index-maker.toml');
  for (const file of [kept, removed]) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, original);
  }
  const hash = createHash('sha256').update(original).digest('hex');
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, JSON.stringify({ 'agent:index-maker': { '.claude/agents/index-maker.md': hash, '.codex/agents/index-maker.toml': hash } }));
  fs.writeFileSync(kept, '---\nname: index-maker\ndescription: perso\n---\n');
  declareBundledSkills(folder);
  assert.equal(fs.existsSync(removed), false);
  assert.equal(fs.existsSync(kept), true);
  assert.equal('agent:index-maker' in JSON.parse(fs.readFileSync(marker, 'utf8')), false);
});
