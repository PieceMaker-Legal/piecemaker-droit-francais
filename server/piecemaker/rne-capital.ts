import { createRequire } from 'node:module';
import path from 'node:path';

const months = Array.from({ length: 12 }, (_, month) => new Date(2020, month, 1).toLocaleString('fr-FR', { month: 'long' }));

export async function readRneCapital(siren: string) {
  if (!/^\d{9}$/.test(siren)) throw new Error('SIREN invalide.');
  const url = `https://data.inpi.fr/export/companies?format=pdf&ids=%5B${siren}%5D`;
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), redirect: 'error' });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  const moduleName = 'pdfjs-dist/legacy/build/pdf.mjs';
  const pdfjs: typeof import('pdfjs-dist') = await import(moduleName);
  const standardFontDataUrl = path.resolve(path.dirname(createRequire(import.meta.url).resolve(moduleName)), '../../standard_fonts') + path.sep;
  const task = pdfjs.getDocument({ data: bytes, standardFontDataUrl });
  try {
    const page = await (await task.promise).getPage(1);
    const text = (await page.getTextContent()).items.map((item) => 'str' in item ? item.str : '').join(' ').replace(/\s+/g, ' ');
    const number = /SIREN\s*\(siège\)\s*:\s*(\d{3} ?\d{3} ?\d{3})\b/i.exec(text);
    const issued = /à la date du (\d{1,2})(?:er)? (\p{L}+) (\d{4})/iu.exec(text);
    const amount = /Capital social\s*:\s*([\d ]+(?:[.,]\d+)?\s*(?:[A-Z]{3}\b|€))/.exec(text);
    if (number?.[1].replace(/ /g, '') !== siren || !issued || !amount) return null;
    const month = months.indexOf(issued[2].toLowerCase()) + 1;
    if (!month) return null;
    const date = `${issued[3]}-${String(month).padStart(2, '0')}-${issued[1].padStart(2, '0')}`;
    return { capital: amount[1].trim(), date, url };
  } finally {
    await task.destroy();
  }
}
