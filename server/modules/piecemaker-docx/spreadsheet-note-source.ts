import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';

import type { SpreadsheetNoteSourceResult } from '../../../shared/piecemaker/docx-spreadsheet-source.js';

import { PieceLocationError } from './docx-document-errors.js';

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_XML_BYTES = 10 * 1024 * 1024;
const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';

function digest(value: Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function within(root: string, file: string) {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function parseXml(xml: string) {
  return new DOMParser({ errorHandler: (level, message) => { if (level !== 'warning') throw new Error(message); } }).parseFromString(xml, 'application/xml');
}

function columnNumber(value: string) {
  return [...value].reduce((number, character) => number * 26 + character.charCodeAt(0) - 64, 0);
}

function columnName(value: number) {
  let number = value;
  let name = '';
  while (number > 0) {
    number -= 1;
    name = String.fromCharCode(65 + number % 26) + name;
    number = Math.floor(number / 26);
  }
  return name;
}

export class InvalidCellError extends Error {}

function address(value: string) {
  const match = /^([A-Z]{1,3})([1-9]\d{0,6})$/i.exec(value);
  if (!match) throw new InvalidCellError('Adresse de cellule invalide.');
  const column = columnNumber(match[1].toUpperCase());
  const row = Number(match[2]);
  if (column > 16_384 || row > 1_048_576) throw new InvalidCellError('Adresse de cellule invalide.');
  return { column, row };
}

function parseRange(value: string) {
  const parts = value.split(':');
  if (parts.length > 2) throw new InvalidCellError('Plage invalide.');
  const start = address(parts[0]);
  const end = address(parts[1] ?? parts[0]);
  const rows = end.row - start.row + 1;
  const columns = end.column - start.column + 1;
  if (rows < 1 || columns < 1 || rows * columns > 100) throw new InvalidCellError('Plage trop grande ou inversée.');
  return { start, end, rows, columns };
}

async function xmlFile(archive: JSZip, name: string) {
  const file = archive.file(name);
  if (!file) return null;
  const size = (file as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
  if (size !== undefined && size > MAX_XML_BYTES) throw new Error('Classeur trop volumineux.');
  return parseXml(await file.async('string'));
}

export async function resolveSpreadsheetNoteSource(input: {
  project: string;
  reference: string;
  sheet: string;
  range: string;
  fingerprint?: string;
}): Promise<SpreadsheetNoteSourceResult> {
  if (typeof input.reference !== 'string' || !input.reference || input.reference.length > 4096 || path.isAbsolute(input.reference)
    || typeof input.sheet !== 'string' || !input.sheet || input.sheet.length > 255
    || typeof input.range !== 'string' || input.range.length > 50
    || (input.fingerprint !== undefined && !/^[a-f0-9]{64}$/.test(input.fingerprint))) throw new Error('Référence de classeur invalide.');
  const selection = parseRange(input.range);
  const root = await realpath(input.project);
  const unresolved = path.resolve(root, input.reference);
  if (!within(root, unresolved)) throw new PieceLocationError('Classeur hors du dossier.');
  const file = await realpath(unresolved);
  const metadata = await stat(file);
  if (!within(root, file) || !metadata.isFile() || !file.toLowerCase().endsWith('.xlsx')) throw new PieceLocationError('Classeur hors du dossier.');
  if (metadata.size > MAX_FILE_BYTES) throw new Error('Classeur trop volumineux.');
  const bytes = await readFile(file);
  const fingerprint = digest(bytes);
  const base = { reference: path.relative(root, file), fingerprint, sheet: input.sheet, range: input.range.toUpperCase(), cells: [] as SpreadsheetNoteSourceResult['cells'] };
  if (input.fingerprint && input.fingerprint !== fingerprint) return { status: 'stale', ...base };
  const archive = await JSZip.loadAsync(bytes);
  const workbook = await xmlFile(archive, 'xl/workbook.xml');
  const relationships = await xmlFile(archive, 'xl/_rels/workbook.xml.rels');
  if (!workbook || !relationships) throw new Error('Classeur illisible.');
  const sheet = Array.from(workbook.getElementsByTagNameNS(MAIN_NS, 'sheet')).find((entry) => entry.getAttribute('name') === input.sheet);
  if (!sheet) return { status: 'unavailable', ...base };
  const relationId = sheet.getAttributeNS(REL_NS, 'id');
  const relation = Array.from(relationships.getElementsByTagNameNS(PACKAGE_REL_NS, 'Relationship')).find((entry) => entry.getAttribute('Id') === relationId);
  const target = relation?.getAttribute('Target') ?? '';
  if (!target || relation?.getAttribute('TargetMode') === 'External') throw new Error('Feuille de classeur invalide.');
  const sheetPath = target.startsWith('/') ? target.slice(1) : path.posix.normalize(path.posix.join('xl', target));
  if (!sheetPath.startsWith('xl/worksheets/')) throw new Error('Feuille de classeur invalide.');
  const worksheet = await xmlFile(archive, sheetPath);
  if (!worksheet) return { status: 'unavailable', ...base };
  const sharedStringsXml = await xmlFile(archive, 'xl/sharedStrings.xml');
  const sharedStrings = sharedStringsXml
    ? Array.from(sharedStringsXml.getElementsByTagNameNS(MAIN_NS, 'si')).map((item) => Array.from(item.getElementsByTagNameNS(MAIN_NS, 't')).map((text) => text.textContent ?? '').join(''))
    : [];
  const indexed = new Map<string, { value: string | null; formula: boolean }>();
  for (const cell of Array.from(worksheet.getElementsByTagNameNS(MAIN_NS, 'c'))) {
    const rawReference = cell.getAttribute('r');
    if (!rawReference) throw new Error('Cellule de classeur invalide.');
    const ref = rawReference.toUpperCase();
    const coordinate = address(ref);
    if (coordinate.row < selection.start.row || coordinate.row > selection.end.row || coordinate.column < selection.start.column || coordinate.column > selection.end.column) continue;
    const valueElement = cell.getElementsByTagNameNS(MAIN_NS, 'v').item(0);
    const formula = Boolean(cell.getElementsByTagNameNS(MAIN_NS, 'f').item(0));
    const type = cell.getAttribute('t');
    const raw = valueElement?.textContent ?? null;
    const inline = Array.from(cell.getElementsByTagNameNS(MAIN_NS, 'is'))[0];
    const inlineValue = inline ? Array.from(inline.getElementsByTagNameNS(MAIN_NS, 't')).map((text) => text.textContent ?? '').join('') : null;
    const value = type === 's' && raw !== null
      ? sharedStrings[Number(raw)] ?? null
      : type === 'inlineStr' ? inlineValue : raw;
    indexed.set(ref, { value, formula });
  }
  let missingFormulaValue = false;
  let missingCell = false;
  for (let row = selection.start.row; row <= selection.end.row; row += 1) {
    for (let column = selection.start.column; column <= selection.end.column; column += 1) {
      const ref = `${columnName(column)}${row}`;
      const cell = indexed.get(ref);
      if (!cell) missingCell = true;
      const value = cell ?? { value: null, formula: false };
      if (value.formula && value.value === null) missingFormulaValue = true;
      base.cells.push({ address: ref, ...value });
    }
  }
  return { status: missingFormulaValue || missingCell ? 'unavailable' : 'verified', ...base };
}
