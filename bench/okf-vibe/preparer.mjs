import fs from 'node:fs';
import path from 'node:path';
const [racine, port] = process.argv.slice(2);
const dossier = path.join(racine, process.argv[5] || 'dossier');
const P = {
'01 Projet de contrat': ['2026-02-10', 'Contrat', `# Projet de contrat de maintenance

PROJET - version de travail du 10 février 2026, non signée

Entre la Société Exemple SAS, ci-après le Client, et Jean Dupont, entrepreneur individuel, ci-après le Prestataire.

Article 5 - Prix. Le Client verse au Prestataire un prix mensuel de 900 euros hors taxes.

Article 8 - Résiliation. Chaque partie peut résilier le contrat avec un préavis de deux mois.`],
'02 Contrat de maintenance': ['2026-03-01', 'Contrat', `# Contrat de maintenance

Entre la Société Exemple SAS, ci-après le Client, et Jean Dupont, entrepreneur individuel, ci-après le Prestataire.

Article 1 - Objet. Le Prestataire assure la maintenance des ascenseurs de l'immeuble situé 12 rue des Lilas à Paris.

Article 5 - Prix. Le Client verse au Prestataire un prix mensuel de 1 000 euros hors taxes, payable le 5 de chaque mois.

Article 7 - Pénalités. Tout retard de paiement entraîne une pénalité de 4,50 % du montant dû.

Article 8 - Résiliation. Chaque partie peut résilier le contrat avec un préavis de trois mois, notifié par lettre recommandée.

Le présent contrat remplace le projet du 10 février 2026.

Fait à Paris le 1er mars 2026. Signé par les deux parties : Jean Dupont ; pour la Société Exemple SAS, Marie Martin, présidente.`],
'03 Accord de confidentialité': ['2026-03-01', 'Accord', `# Accord de confidentialité - version d'exécution

Entre la Société Exemple SAS et Jean Dupont.

Article 2 - Durée. L'obligation de confidentialité dure cinq ans.

Pour la Société Exemple SAS : ______________ Date : __________

Pour Jean Dupont : ______________ Date : __________`],
'04 Avenant 1': ['2026-04-02', 'Avenant', `# Avenant n° 1 au contrat de maintenance du 1er mars 2026

Article 1. L'article 5 du contrat de maintenance est modifié : le prix mensuel est porté à 1 200 euros hors taxes à compter du 1er mai 2026.

Article 2. Les autres stipulations du contrat restent inchangées.

Signé par les deux parties à Paris le 2 avril 2026.`],
'05 Avenant 2': ['2026-05-20', 'Avenant', `# Projet d'avenant n° 2 au contrat de maintenance

Document de travail du 20 mai 2026, soumis à la signature du Client, non signé à ce jour.

Article 1. L'article 5 du contrat de maintenance serait modifié : le prix mensuel serait porté à 1 500 euros hors taxes à compter du 1er juin 2026.`],
'06 Facture juin': ['2026-06-05', 'Facture', `# Facture n° 2026-06

Jean Dupont à la Société Exemple SAS, le 5 juin 2026.

Maintenance des ascenseurs, juin 2026 : 1 500 euros hors taxes, en application de l'avenant n° 2.

Payable à réception.`],
'07 Mise en demeure': ['2026-07-10', 'Courrier', `# Mise en demeure

Lettre recommandée de Jean Dupont à la Société Exemple SAS, le 10 juillet 2026.

Malgré ma facture n° 2026-06 du 5 juin 2026, vous restez me devoir 1 500 euros hors taxes. Je vous mets en demeure de payer cette somme sous quinze jours, majorée de la pénalité de 4,50 % prévue à l'article 7 du contrat.`],
'08 Réponse': ['2026-07-18', 'Courrier', `# Réponse à la mise en demeure

Lettre de la Société Exemple SAS à Jean Dupont, le 18 juillet 2026.

Nous contestons votre mise en demeure du 10 juillet 2026. L'avenant n° 2 n'a jamais été signé par notre société. Le prix applicable en juin 2026 reste de 1 200 euros hors taxes.

Par la présente, nous vous notifions la résiliation du contrat, avec effet au 18 octobre 2026.`],
};
const SUJETS = ['cabine', 'câbles de traction', 'portes palières', 'armoire électrique', 'parachute', 'éclairage de secours', 'téléalarme', 'treuil', 'guides', 'contrepoids', 'limiteur de vitesse', 'boutons de palier'];
const ACTES = ['contrôle visuel', 'graissage', 'réglage', 'mesure d’usure', 'essai de fonctionnement', 'nettoyage', 'resserrage', 'relevé de tension'];
let g = 7;
const tirer = (n) => (g = (g * 1103515245 + 12345) % 2147483648) % n;
const visites = (mois, nombre) => Array.from({ length: nombre }, (_, i) => `${i + 1}. Le ${1 + tirer(28)} ${mois} 2026, ${ACTES[tirer(8)]} : ${SUJETS[tirer(12)]} de l'ascenseur ${'ABCD'[tirer(4)]}. Durée ${10 + tirer(80)} minutes. Valeur relevée ${tirer(400) / 10}, seuil ${20 + tirer(40)}. Observation : ${['rien à signaler', 'usure normale', 'pièce à surveiller', 'jeu corrigé sur place'][tirer(4)]}, prochain passage dans ${2 + tirer(8)} semaines.`).join('\n\n');
const annexe = (titre) => `\n\n## Annexe technique - ${titre}\n\n` + SUJETS.flatMap((s) => ACTES.map((a) => `- ${s}, ${a} : fréquence ${1 + tirer(12)} mois, tolérance ${tirer(90) / 10} mm, temps prévu ${10 + tirer(50)} minutes, technicien habilité niveau ${1 + tirer(3)}.`)).join('\n');
for (const nom of ['01 Projet de contrat', '02 Contrat de maintenance']) P[nom][2] += annexe('programme de maintenance');
const MOIS = [['mars', '03'], ['avril', '04'], ['mai', '05'], ['juin', '06'], ['juillet', '07'], ['août', '08']];
MOIS.forEach(([mois, numero], i) => {
  const panne = mois === 'juin' ? '\n\n## Incident\n\nLe 17 juin 2026, l\'ascenseur B est resté bloqué quatre heures entre le deuxième et le troisième étage. Le Prestataire est intervenu à 14 h 20.' : '';
  P[`${String(9 + i).padStart(2, '0')} Rapport de visite ${mois}`] = [`2026-${numero}-28`, 'Rapport', `# Rapport de maintenance - ${mois} 2026\n\nÉtabli par Jean Dupont le 28 ${mois} 2026 pour la Société Exemple SAS.\n\n${visites(mois, 45)}${panne}\n\n${visites(mois, 45)}`];
});
fs.mkdirSync(path.join(dossier, 'Pièces'), { recursive: true });
const col = (index, name, format) => ({ index, name, prompt: name, format });
const columns = [col(0, 'Date', 'date'), col(1, 'Type', 'text'), col(2, 'Résumé', 'text')];
const rows = [], cells = {};
for (const [i, [nom, [date, nature, texte]]] of Object.entries(P).entries()) {
  fs.writeFileSync(path.join(dossier, 'Pièces', nom + '.md'), texte + '\n');
  const id = `r${i + 1}`, piece = `Pièces/${nom}.md`;
  rows.push({ id, label: nom, piece, documents: [{ id, source: piece, name: nom }], status: 'done' });
  cells[id] = Object.fromEntries([date, nature, nom].map((summary, c) => [c, { summary, flag: 'grey', reasoning: '', citations: [], status: 'done' }]));
}
const now = new Date().toISOString();
const review = { title: 'Case index', templateName: 'Case index', createdAt: now, updatedAt: now, columns, rows, cells };
if (process.argv[4] === '--index') {
  const base = `http://127.0.0.1:${port}/api/piecemaker/local`;
  const folder = fs.realpathSync(dossier);
  const put = await fetch(`${base}/index-review`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ folder, fichier: 'Case index.json', review }) });
  console.log('index', put.status, (await put.text()).slice(0, 300));
  const okf = await fetch(`${base}/okf`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ folder, action: 'read' }) });
  const lu = JSON.parse(await okf.text());
  console.log('okf', okf.status, lu.resultat?.fiches?.length ?? lu);
}
console.log(dossier);
