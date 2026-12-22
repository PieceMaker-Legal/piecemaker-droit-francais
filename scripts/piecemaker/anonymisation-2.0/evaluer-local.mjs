import { fail, ReviewError } from './generer-chunks-par-pseudonyme.mjs';
import { execute, requestFor, verifyLocalModel } from './modeles.mjs';

const cases = [
  ['ok', ['Mme PERSONNE_PHYSIQUE_1 représente la société.', 'Mme PERSONNE_PHYSIQUE_1 signe pour la société.']],
  ['type', ['La société PERSONNE_PHYSIQUE_1, société par actions simplifiée, est immatriculée au registre du commerce.']],
  ['fusion', ['Mme PERSONNE_PHYSIQUE_1 est née en 1980.', 'Son frère, M. PERSONNE_PHYSIQUE_1, est né en 1985.']],
  ['doublon', ['Mme PERSONNE_PHYSIQUE_1 est également désignée sous le pseudonyme PERSONNE_PHYSIQUE_2.']],
  ['incertain', ['PERSONNE_PHYSIQUE_1']],
];

try {
  const local = process.argv[2];
  if (!local || /cloud/i.test(local)) throw new ReviewError('Indiquez le nom du modèle Ollama installé localement.');
  const options = { local };
  await verifyLocalModel(options);
  const results = [];
  for (const [attendu, excerpts] of cases) {
    const job = requestFor(['PERSONNE_PHYSIQUE_1'], excerpts, local, options);
    const start = performance.now();
    const { avis } = await execute(job, options);
    results.push({ attendu, obtenu: avis[0].motif, ms: Math.round(performance.now() - start) });
  }
  console.log(JSON.stringify({ modele: local, corrects: results.filter(row => row.attendu === row.obtenu).length, essais: results }, null, 2));
} catch (error) {
  fail(error);
}
