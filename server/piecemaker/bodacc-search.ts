import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import express, { type Request, type Response } from 'express';

import { readRneCapital } from './rne-capital.js';
import { findApplicationRoot, getModuleDirectory } from '@/shared/utils.js';

type McpContent = {
  type?: string;
  text?: string;
  resource?: { text?: string };
};

type McpMessage = {
  id?: number;
  error?: { message?: string };
  result?: { content?: McpContent[]; isError?: boolean };
};

export type BodaccAnnouncement = {
  id: string;
  datePublication: string;
  typeAvis: string;
  familleAvis: string;
  commercant: string;
  ville: string;
  tribunal: string;
  jugement: string;
  acte: string;
  capital?: string;
  url: string;
};

export type BodaccSearchResult = {
  siren: string;
  total: number;
  alertes: string[];
  annonces: BodaccAnnouncement[];
};

const BODACC_FAMILY_CODES = new Set([
  'dpc',
  'modification',
  'creation',
  'radiation',
  'collective',
  'vente',
  'immatriculation',
  'divers',
  'conciliation',
  'retablissement_professionnel',
  'inconnue',
]);

const MCP_TIMEOUT_MS = 45_000;

const LEGIFRANCE_SERVER = path.join(findApplicationRoot(getModuleDirectory(import.meta.url)), 'server', 'piecemaker', 'vendor', 'mcp', 'legifrance', 'server.mjs');

function mcpCall(tool: string, argumentsValue: Record<string, string>): Promise<McpMessage> {
  return new Promise((resolve, reject) => {
    const processHandle = spawn(process.execPath, [LEGIFRANCE_SERVER], {
      env: { ...process.env, PIECEMAKER_FICHE_PARTIE: tool === 'Search_Jurisprudence' ? '1' : '0', PYTHONDONTWRITEBYTECODE: '1' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let settled = false;
    const timeout = setTimeout(() => {
      processHandle.kill('SIGTERM');
      reject(new Error('Le serveur MCP Légifrance n’a pas répondu à temps.'));
    }, MCP_TIMEOUT_MS);
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      callback();
    };
    processHandle.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
      for (const line of stdout.split(/\r?\n/).slice(0, -1)) {
        try {
          const message = JSON.parse(line) as McpMessage;
          if (message.id === 3) finish(() => resolve(message));
        } catch {
          continue;
        }
      }
      stdout = stdout.split(/\r?\n/).at(-1) || '';
    });
    processHandle.once('error', (error) => finish(() => reject(error)));
    processHandle.once('close', (code) => {
      if (!settled) finish(() => reject(new Error(code === null ? 'Le processus Légifrance a été interrompu.' : `Le processus Légifrance s’est arrêté (${code}).`)));
    });
    processHandle.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'piecemaker-dossier', version: '0.1.0' } } })}\n`);
    processHandle.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized","params":{}}\n');
    processHandle.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: tool, arguments: argumentsValue } })}\n`);
    processHandle.stdin.end();
  });
}

function normalizedSiren(siren: string, siret: string): string {
  const sirenDigits = siren.replace(/\D/g, '');
  if (sirenDigits.length === 9) return sirenDigits;
  const siretDigits = siret.replace(/\D/g, '');
  if (siretDigits.length === 14) return siretDigits.slice(0, 9);
  if (sirenDigits.length === 14) return sirenDigits.slice(0, 9);
  throw new Error('Un SIREN à 9 chiffres ou un SIRET à 14 chiffres est requis.');
}

function resultContent(message: McpMessage): McpContent[] {
  if (message.error?.message) throw new Error(message.error.message);
  if (message.result?.isError) throw new Error(message.result.content?.find((entry) => entry.type === 'text')?.text || 'Recherche BODACC impossible.');
  return message.result?.content || [];
}

function readHistory(content: McpContent[], siren: string): BodaccSearchResult {
  const resourceText = content.find((entry) => entry.type === 'resource')?.resource?.text;
  if (!resourceText) throw new Error('La réponse BODACC ne contient pas de données exploitables.');
  const history = JSON.parse(resourceText) as { siren?: string; total_annonces?: number; alertes?: string[]; categories?: Record<string, Array<Record<string, unknown>>> };
  const annonces = Object.values(history.categories || {}).flat().map((annonce) => ({
    id: String(annonce.id || ''),
    datePublication: String(annonce.date_parution || annonce.date || ''),
    typeAvis: String(annonce.type_avis || annonce.type || ''),
    familleAvis: String(annonce.famille_avis || ''),
    commercant: String(annonce.commercant || ''),
    ville: String(annonce.ville || ''),
    tribunal: String(annonce.tribunal || ''),
    jugement: String(annonce.jugement || ''),
    acte: String(annonce.acte || ''),
    capital: String(annonce.capital || ''),
    url: String(annonce.url || ''),
  }));
  if (history.siren && history.siren !== siren) throw new Error('Le SIREN des annonces diffère de la recherche.');
  return { siren: history.siren || siren, total: Number(history.total_annonces || annonces.length), alertes: history.alertes || [], annonces };
}

function familyCode(announcement: BodaccAnnouncement): string {
  const family = announcement.familleAvis.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
  if (family.includes('depot') && family.includes('compte')) return 'dpc';
  if (family.includes('modification')) return 'modification';
  if (family.includes('creation')) return 'creation';
  if (family.includes('radiation')) return 'radiation';
  if (family.includes('conciliation')) return 'conciliation';
  if (family.includes('retablissement professionnel')) return 'retablissement_professionnel';
  if (family.includes('procedure') && family.includes('collective')) return 'collective';
  if (family.includes('vente') || family.includes('cession')) return 'vente';
  if (family.includes('immatriculation')) return 'immatriculation';
  if (family.includes('divers')) return 'divers';
  return 'inconnue';
}

function filterFamilies(result: BodaccSearchResult, requestedFamilies: string[] | null): BodaccSearchResult {
  if (requestedFamilies === null) return result;
  const families = [...new Set(requestedFamilies.filter((family) => BODACC_FAMILY_CODES.has(family)))];
  if (families.length === BODACC_FAMILY_CODES.size) return result;
  const annonces = result.annonces.filter((announcement) => families.includes(familyCode(announcement)));
  return { ...result, total: annonces.length, annonces, alertes: result.alertes.filter((alert) => (alert.toLocaleLowerCase().includes('procedure') && families.includes('collective')) || (alert.toLocaleLowerCase().includes('radiation') && families.includes('radiation'))) };
}

export async function searchBodacc(siren: string, siret: string, requestedFamilies: string[] | null): Promise<BodaccSearchResult> {
  const normalized = normalizedSiren(siren, siret);
  const response = await mcpCall('Tracking_BODACC', { siren: normalized, type_recherche: 'historique' });
  return filterFamilies(readHistory(resultContent(response), normalized), requestedFamilies);
}

export async function legifranceText(tool: string, argumentsValue: Record<string, string>): Promise<string> {
  return resultContent(await mcpCall(tool, argumentsValue)).map((entry) => entry.text ?? entry.resource?.text ?? '').join('\n');
}

async function searchPartyDecisions(name: string, siren: string) {
  const legalName = name.replace(/\s*\([^()]*\)\s*$/, '').replace(/["\r\n]/g, ' ').trim();
  const query = [legalName, siren, siren.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')].filter(Boolean).map((value) => `"${value}"`).join(' OU ');
  const result = JSON.parse(await legifranceText('Search_Jurisprudence', { query }));
  if (!Array.isArray(result.decisions) || !Array.isArray(result.avertissements)) throw new Error('Résultats judiciaires invalides.');
  return { decisions: result.decisions, avertissements: result.avertissements };
}

const oneLine = (value: string) => value.replace(/\s*[\r\n]+\s*/g, ' ').trim();

export function bodaccReportMarkdown(result: BodaccSearchResult, generatedAt = new Date()): string {
  const lines = [`# Annonces BODACC — SIREN ${result.siren}`, '', `Généré le ${generatedAt.toLocaleDateString('fr-FR')}`, ''];
  if (!result.annonces.length) return [...lines, `Aucune annonce BODACC trouvée pour le SIREN ${result.siren}.`, ''].join('\n');
  lines.push(`${result.annonces.length} annonce${result.annonces.length > 1 ? 's' : ''} sur ${result.total}.`, '');
  if (result.alertes.length) lines.push('## Alertes', '', ...result.alertes.map((alerte) => `- ${oneLine(alerte)}`), '');
  for (const announcement of result.annonces) {
    const details = [
      ['Date', announcement.datePublication],
      ['Avis', announcement.typeAvis],
      ['Famille', announcement.familleAvis],
      ['Entreprise', announcement.commercant],
      ['Ville', announcement.ville],
      ['Tribunal', announcement.tribunal],
      ['Capital', announcement.capital || ''],
      ['Jugement', announcement.jugement],
      ['Acte', announcement.acte],
    ].filter((entry) => entry[1]);
    lines.push(`## ${oneLine(announcement.typeAvis || announcement.familleAvis || 'Annonce BODACC')} — ${oneLine(announcement.datePublication)}`, '', ...details.map(([label, value]) => `- ${label} : ${oneLine(value)}`));
    if (announcement.url) lines.push('', `[Ouvrir l’annonce officielle](${announcement.url})`);
    lines.push('');
  }
  return lines.join('\n');
}

function writeBodaccReport(projectPath: string, result: BodaccSearchResult): string {
  const directory = path.join(projectPath, '.piecemaker', 'bodacc');
  mkdirSync(directory, { recursive: true });
  const reportPath = path.join(directory, `BODACC-${result.siren}.md`);
  writeFileSync(reportPath, bodaccReportMarkdown(result));
  return reportPath;
}

export function createBodaccSearchRouter() {
  const router = express.Router();
  router.post('/bodacc-search', async (request: Request, response: Response) => {
    const siren = typeof request.body?.siren === 'string' ? request.body.siren : '';
    const siret = typeof request.body?.siret === 'string' ? request.body.siret : '';
    const families = Array.isArray(request.body?.families) ? request.body.families.filter((family: unknown): family is string => typeof family === 'string') : null;
    const projectPath = typeof request.body?.projectPath === 'string' ? request.body.projectPath : '';
    const snapshotOnly = request.body?.snapshotOnly === true;
    if (!snapshotOnly && (!projectPath || !path.isAbsolute(projectPath) || !existsSync(projectPath) || !statSync(projectPath).isDirectory())) {
      response.status(400).json({ error: 'Le dossier du projet est introuvable.' });
      return;
    }
    try {
      const name = typeof request.body?.companyName === 'string' ? request.body.companyName.trim().slice(0, 200) : '';
      const normalized = normalizedSiren(siren, siret);
      const [bodacc, justice, rne] = await Promise.allSettled([
        searchBodacc(normalized, '', families),
        searchPartyDecisions(name, normalized),
        readRneCapital(normalized),
      ]);
      const capitalRne = rne.status === 'fulfilled' ? rne.value : null;
      if (!capitalRne && bodacc.status === 'rejected' && justice.status === 'rejected') throw new Error('BODACC et jurisprudence indisponibles. Vérifiez la connexion PISTE.');
      const result = bodacc.status === 'fulfilled' ? bodacc.value : { siren: normalized, total: 0, annonces: [], alertes: [] };
      const decisions = justice.status === 'fulfilled' ? justice.value : { decisions: [], avertissements: ['Recherche Légifrance et Judilibre indisponible.'] };
      response.json({ ...result, ...decisions, capitalRne, consulteLe: new Date().toISOString(), bodaccDisponible: bodacc.status === 'fulfilled',
        reportPath: !snapshotOnly && bodacc.status === 'fulfilled' ? writeBodaccReport(projectPath, result) : '' });
    } catch (error) {
      response.status(502).json({ error: error instanceof Error ? error.message : 'Recherche BODACC impossible.' });
    }
  });
  return router;
}
