import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { piecemakerPython } from '../../../piecemaker/vendor/mcp/artifacts/python.mjs';

const root = fileURLToPath(new URL('../../../..', import.meta.url));
const legifrance = path.join(root, 'server/piecemaker/vendor/mcp/legifrance');
const exporter = path.join(legifrance, 'scripts/export_contracts.py');
const temporaryDirectories: string[] = [];

function makeTemporaryDirectory() {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'pm-legal-contracts-'));
  temporaryDirectories.push(directory);
  return directory;
}

function testEnvironment(directory: string) {
  return {
    HOME: directory,
    PATH: process.env.PATH ?? '',
    PIECEMAKER_HOME: directory,
    PYTHONIOENCODING: 'utf-8',
    PYTHONNOUSERSITE: '1',
    TMPDIR: directory,
    TEMP: directory,
    TMP: directory,
  };
}

function pythonFor() {
  return piecemakerPython();
}

function runExporter(python: string, script: string, cwd: string, env: NodeJS.ProcessEnv, ...args: string[]) {
  return spawnSync(python, [script, ...args], { cwd, env, encoding: 'utf8' });
}

function copyExporterFixture(directory: string) {
  const fixture = path.join(directory, 'legifrance');
  mkdirSync(path.join(fixture, 'config'), { recursive: true });
  mkdirSync(path.join(fixture, 'tools'), { recursive: true });
  mkdirSync(path.join(fixture, 'scripts'), { recursive: true });
  copyFileSync(path.join(legifrance, 'config/mcp_definitions.py'), path.join(fixture, 'config/mcp_definitions.py'));
  copyFileSync(path.join(legifrance, 'tools/jurisprudence_search.py'), path.join(fixture, 'tools/jurisprudence_search.py'));
  copyFileSync(exporter, path.join(fixture, 'scripts/export_contracts.py'));
  copyFileSync(path.join(legifrance, 'contracts.json'), path.join(fixture, 'contracts.json'));
  return fixture;
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe('catalogue des contrats juridiques', () => {
  it('vérifie le catalogue avec l’export Python réel et un environnement isolé', () => {
    const temporary = makeTemporaryDirectory();
    const python = pythonFor();
    const result = runExporter(python, exporter, temporary, testEnvironment(temporary), '--check');

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
  });

  it('vérifie la copie intacte avant de détecter un catalogue altéré et une définition modifiée', () => {
    const temporary = makeTemporaryDirectory();
    const fixture = copyExporterFixture(temporary);
    const python = pythonFor();
    const script = path.join(fixture, 'scripts/export_contracts.py');
    const catalog = path.join(fixture, 'contracts.json');
    const env = testEnvironment(temporary);
    const original = readFileSync(catalog, 'utf8');

    const intact = runExporter(python, script, temporary, env, '--check');
    expect(intact.error).toBeUndefined();
    expect(intact.status).toBe(0);
    expect(intact.stdout).toBe('');
    expect(intact.stderr).toBe('');

    writeFileSync(catalog, '{}\n');
    const alteredCatalog = runExporter(python, script, temporary, env, '--check');
    expect(alteredCatalog.error).toBeUndefined();
    expect(alteredCatalog.status).toBe(1);
    expect(alteredCatalog.stderr).toContain('contracts.json ne correspond pas aux définitions Python');
    expect(readFileSync(catalog, 'utf8')).toBe('{}\n');

    writeFileSync(catalog, original);
    const definitions = path.join(fixture, 'config/mcp_definitions.py');
    const source = readFileSync(definitions, 'utf8');
    const originalDescription = 'Requête unique, appliquée telle quelle à Légifrance et à Judilibre.';
    expect(source.split(originalDescription)).toHaveLength(2);
    writeFileSync(definitions, source.replace(originalDescription, 'Requête juridique modifiée pour le contrôle.'));
    const changedSource = runExporter(python, script, temporary, env, '--check');
    expect(changedSource.error).toBeUndefined();
    expect(changedSource.status).toBe(1);
    expect(changedSource.stderr).toContain('contracts.json ne correspond pas aux définitions Python');
    expect(readFileSync(catalog, 'utf8')).toBe(original);
  });

  it.each([
    ['mutation par update', 'MCP_TOOLS[0]["annotations"].update({"readOnlyHint": False})'],
    ['ajout de ressource', 'MCP_RESOURCES.append({"uri": "resource://fictif", "name": "Fictif", "mimeType": "text/plain"})'],
    ['mutation par alias', 'ressources = MCP_RESOURCES\nressources.append({"uri": "resource://fictif", "name": "Fictif", "mimeType": "text/plain"})'],
    ['mutation après boucle', '_tool["annotations"]["readOnlyHint"] = False'],
    ['branche else de boucle', ''],
  ])('détecte une divergence après %s', (_label, mutation) => {
    const temporary = makeTemporaryDirectory();
    const fixture = copyExporterFixture(temporary);
    const python = pythonFor();
    const script = path.join(fixture, 'scripts/export_contracts.py');
    const env = testEnvironment(temporary);
    const definitions = path.join(fixture, 'config/mcp_definitions.py');
    const catalog = path.join(fixture, 'contracts.json');
    const source = readFileSync(definitions, 'utf8');
    const originalCatalog = readFileSync(catalog, 'utf8');

    const intact = runExporter(python, script, temporary, env, '--check');
    expect(intact.error).toBeUndefined();
    expect(intact.status).toBe(0);
    expect(intact.stdout).toBe('');
    expect(intact.stderr).toBe('');

    const altered = _label === 'branche else de boucle'
      ? source.replace(
        '    }\n\n# ============================================================================\n# RESSOURCES MCP',
        '    }\nelse:\n    MCP_TOOLS[0]["annotations"]["readOnlyHint"] = False\n\n# ============================================================================\n# RESSOURCES MCP',
      )
      : `${source}\n${mutation}\n`;
    expect(altered).not.toBe(source);
    writeFileSync(definitions, altered);
    const result = runExporter(python, script, temporary, env, '--check');
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('contracts.json ne correspond pas aux définitions Python');
    expect(result.stderr).not.toContain('Traceback');
    expect(readFileSync(catalog, 'utf8')).toBe(originalCatalog);
  });

  it('refuse un import d’un autre module du projet avec le code 2', () => {
    const temporary = makeTemporaryDirectory();
    const fixture = copyExporterFixture(temporary);
    const python = pythonFor();
    const script = path.join(fixture, 'scripts/export_contracts.py');
    const env = testEnvironment(temporary);
    const definitions = path.join(fixture, 'config/mcp_definitions.py');
    const catalog = path.join(fixture, 'contracts.json');
    const originalCatalog = readFileSync(catalog, 'utf8');
    const intact = runExporter(python, script, temporary, env, '--check');

    expect(intact.error).toBeUndefined();
    expect(intact.status).toBe(0);

    writeFileSync(definitions, `${readFileSync(definitions, 'utf8')}\nfrom tools.legifrance_client import legifrance_client\n`);
    const result = runExporter(python, script, temporary, env, '--check');

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Import d’un autre module du projet refusé : tools.legifrance_client');
    expect(result.stderr).not.toContain('Traceback');
    expect(readFileSync(catalog, 'utf8')).toBe(originalCatalog);
  });

  it('lit le catalogue JSON sans démarrer Python', () => {
    const contracts = JSON.parse(readFileSync(path.join(legifrance, 'contracts.json'), 'utf8'));

    expect(contracts.tools).toHaveLength(7);
    expect(contracts.tools.every((tool: { annotations?: unknown }) => tool.annotations)).toBe(true);
    expect(contracts.connectionTool.name).toBe('connexion');
    expect(contracts.connectionTool.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: false,
      openWorldHint: false,
    });
    expect(contracts.initializeInstructions).toEqual(expect.any(String));
    expect(contracts.instructionsConnexion).toEqual(expect.any(String));
    expect(contracts.resources[0]).toMatchObject({ uri: expect.any(String), name: expect.any(String), mimeType: expect.any(String) });
  });
});
