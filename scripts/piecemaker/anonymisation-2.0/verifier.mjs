import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import Database from 'better-sqlite3';
import { digest, fail, prepare, ReviewError } from './generer-chunks-par-pseudonyme.mjs';
import { collect, execute, requestFor, submit, verifyLocalModel } from './modeles.mjs';

const dollars = amount => Number((amount / 1e9).toFixed(9));

function groups(data, targets, radius, group) {
  const result = [];
  for (const code of targets) {
    const last = result.at(-1);
    const start = data.positions.get(code)[0];
    if (group && last && last.length < 8 && start - data.positions.get(last[0])[0] <= 2 * radius) last.push(code);
    else result.push([code]);
  }
  return result;
}

function ledger(data, run) {
  const path = data.databasePath + '.revue.sqlite';
  const empty = !run && !existsSync(path);
  const db = new Database(empty ? ':memory:' : path, { readonly: !run && !empty });
  if (run || empty) db.exec('CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY, project TEXT NOT NULL, cost INTEGER NOT NULL, batch TEXT, result TEXT)');
  const total = db.prepare('SELECT COALESCE(SUM(cost),0) AS total FROM reviews WHERE project=?');
  const get = db.prepare('SELECT result, batch FROM reviews WHERE id=?');
  const insert = db.prepare('INSERT INTO reviews(id,project,cost) VALUES(?,?,?)');
  const finish = db.prepare('UPDATE reviews SET result=?, cost=?, batch=NULL WHERE id=?');
  const queue = db.prepare('UPDATE reviews SET batch=? WHERE id=?');
  const spent = () => total.get(data.projectId).total;
  const archive = db.prepare('UPDATE reviews SET id=hex(randomblob(32)) WHERE id=? AND result IS NULL AND batch IS NULL');
  const reserve = db.transaction((jobs, budget, retry) => {
    if (spent() + jobs.reduce((sum, job) => sum + job.reserve, 0) > budget) {
      throw new ReviewError('Plafond du dossier atteint. Aucun nouvel envoi pour cette réservation.');
    }
    for (const job of jobs) {
      if (retry === job.id) archive.run(job.id);
      if (get.get(job.id)) throw new ReviewError('Requête déjà réservée. Relancez la lecture du cache.');
      insert.run(job.id, data.projectId, job.reserve);
    }
  });
  return {
    spent,
    find: job => get.get(job.id),
    reserve: reserve.immediate,
    save: (job, result) => finish.run(JSON.stringify(result.avis), result.cost, job.id),
    interrupted: job => db.prepare('UPDATE reviews SET batch=NULL WHERE id=? AND result IS NULL').run(job.id),
    queue: db.transaction((jobs, batch) => { for (const job of jobs) queue.run(batch, job.id); }),
    close: () => db.close(),
  };
}

async function processStage(jobs, options, cache, report) {
  const pending = new Map();
  const fresh = [];
  for (const job of jobs) {
    const row = cache.find(job);
    if (row?.result) report.cache += job.codes.length;
    else if (row?.batch) {
      if (!options.lot) throw new ReviewError('Un lot attend ses résultats. Reprenez avec --lot.');
      if (!pending.has(row.batch)) pending.set(row.batch, []);
      pending.get(row.batch).push(job);
    } else if (row && options.reessayer !== job.id) {
      report.reservationsSansResultat.push(job.id);
    } else fresh.push(job);
  }
  const estimate = fresh.reduce((sum, job) => sum + job.estimate, 0);
  const reserve = fresh.reduce((sum, job) => sum + job.reserve, 0);
  report.etapes.push({
    modele: jobs[0].body.model, requetes: fresh.length, estimationUSD: dollars(estimate),
    reserveUSD: dollars(reserve), depassePlafond: cache.spent() + reserve > options.budget,
  });
  if (options.run) {
    for (const [id, batchJobs] of pending) {
      if (await collect(id, batchJobs, options, cache)) pending.delete(id);
    }
    if (report.reservationsSansResultat.length && !options.reessayer) {
      throw new ReviewError('Requête en cours ou résultat inconnu. Réservation conservée. Identifiants : ' + report.reservationsSansResultat.join(', '));
    }
    if (fresh.length && !options.local && cache.spent() + reserve > options.budget) {
      throw new ReviewError('Plafond insuffisant pour cette étape. Aucun nouvel envoi.');
    }
    if (fresh.length && options.local) await verifyLocalModel(options);
    if (fresh.length && options.lot) {
      cache.reserve(fresh, options.budget, options.reessayer);
      const id = await submit(fresh, options);
      cache.queue(fresh, id);
      pending.set(id, fresh);
    } else {
      for (const job of fresh) {
        if (!options.local) cache.reserve([job], options.budget, options.reessayer);
        const result = await execute(job, options);
        if (options.local) cache.reserve([job], options.budget);
        cache.save(job, result);
      }
    }
  }
  report.lotsEnCours = [...pending.keys()];
  return jobs.flatMap(job => {
    const row = cache.find(job);
    return row?.result ? JSON.parse(row.result).map(avis => ({ ...avis, cibles: job.codes })) : [];
  });
}

export async function review(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, options: {
      grouper: { type: 'boolean' }, progressif: { type: 'boolean' }, lot: { type: 'boolean' },
      envoyer: { type: 'string' }, reessayer: { type: 'string' }, plafond: { type: 'string' }, local: { type: 'string' }, apercu: { type: 'boolean' },
    },
  });
  if (positionals.length !== 3) throw new ReviewError('Usage : node verifier.mjs <project_id> <dossier> <markdown> [options]');
  const data = prepare(...positionals);
  const { local, envoyer, lot, grouper, progressif, plafond, apercu } = values;
  if (local !== undefined && (!local.trim() || lot || envoyer !== undefined || /cloud/i.test(local))) {
    throw new ReviewError('Le mode local exige un modèle installé et exclut tout envoi externe.');
  }
  if (plafond !== undefined && !/^\d{1,6}(?:\.\d{1,6})?$/.test(plafond)) throw new ReviewError('Plafond USD invalide.');
  const budget = local || plafond === undefined ? Infinity : Math.round(Number(plafond) * 1e9);
  const targets = [...data.positions.keys()].filter(code => !data.alerts.has(code));
  const stages = progressif ? [12, 24, 64] : [24, 64];
  const scope = digest([data.projectId, local || digest(process.env.OPENAI_API_KEY || '')]);
  const options = { ...values, scope, budget, run: Boolean(local || envoyer) };
  const makeJobs = (codes, radius) => groups(data, codes, radius, grouper).map(cibles =>
    requestFor(cibles, data.excerpts(cibles, radius), radius === 64 ? 'gpt-5.4' : 'gpt-5.4-mini', options));
  const preview = stages.map(radius => makeJobs(targets, radius).map(job => job.body));
  const fingerprint = digest([data.projectId, preview, lot, grouper, progressif, values.reessayer]);
  if (envoyer !== undefined && (envoyer !== fingerprint || !process.env.OPENAI_API_KEY || !Number.isFinite(budget) || budget <= 0)) {
    throw new ReviewError('Envoi refusé. Vérifiez l’empreinte, OPENAI_API_KEY et --plafond en dollars.');
  }
  const cache = ledger(data, options.run);
  const report = {
    empreinte: fingerprint, simulation: !options.run, codesDuMapping: data.codes.size,
    absents: [...data.codes.keys()].filter(code => !data.positions.has(code)),
    alertesLocales: Object.fromEntries(data.alerts), etapes: [], cache: 0, avis: {}, reservationsSansResultat: [],
    ...(apercu && { apercu: preview }),
  };
  try {
    let remaining = targets;
    for (const radius of stages) {
      if (!remaining.length) break;
      const jobs = makeJobs(remaining, radius);
      const results = await processStage(jobs, options, cache, report);
      for (const { code, ...avis } of results) {
        report.avis[code] = { ...avis, rayon: radius, modele: jobs[0].body.model };
        if (apercu && avis.extrait) report.avis[code].passage = data.excerpts(avis.cibles, radius)[avis.extrait - 1];
      }
      if (results.length !== remaining.length) break;
      remaining = results.filter(avis => avis.motif === 'incertain').map(avis => avis.code);
    }
    report.cumulReserveInclusUSD = dollars(cache.spent());
    report.sansAvis = targets.filter(code => !report.avis[code]);
    report.aRelire = [...data.alerts.keys(), ...targets.filter(code => report.avis[code]?.motif !== 'ok')];
    return report;
  } finally {
    cache.close();
  }
}

if (import.meta.main) {
  try { console.log(JSON.stringify(await review(process.argv.slice(2)), null, 2)); } catch (error) { fail(error); }
}
