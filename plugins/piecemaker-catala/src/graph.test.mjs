import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { human, reasoning, reasoningCard, reasoningSteps, reasoningIssues, reasoningText } from './graph.ts';

globalThis.DOMParser = new JSDOM().window.DOMParser;

test('keeps scenario truth separate from evidence, including a false input', () => {
  for (const [value, expected] of [['true', 'Oui'], ['false', 'Non']]) {
    const model = reasoning(`digraph G {
      x001 [label=<<table><tr><td>demande</td><td>${value}</td></tr></table>>];
      subgraph cluster_inputs { x001; }
    }`);
    const card = new JSDOM(reasoningCard(model.steps[0], model)).window.document;
    assert.equal(card.querySelector('.pmc-value').textContent, expected);
    assert.doesNotMatch(card.body.textContent, /Établi|Non établi/);
    assert.doesNotMatch(card.body.textContent, /Hypothèse du scénario/);
    assert.equal(reasoningIssues(model).length, 0);
  }
});

const module = {
  nom: 'resolution.catala_fr',
  chemin: '/dossiers/exemple/.piecemaker/catala/resolution/resolution.catala_fr',
  contenu: `> Module Resolution

## Article 1226 du code civil

[Article 1226](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032041472)
« Le créancier peut, à ses risques et périls, résoudre le contrat par voie de notification. »

\`\`\`catala-metadata
déclaration champ d'application RésolutionUnilatérale:
  entrée mise_en_demeure contenu booléen
  résultat résolution_possible contenu booléen
\`\`\`

\`\`\`catala
champ d'application RésolutionUnilatérale:
  définition résolution_possible égal à mise_en_demeure
\`\`\`

## Pièce 2

Concerne : mise_en_demeure

[Pièce 2, lettre](../../../pieces/lettre-jean-dupont.md)
Citation : « Société Exemple SAS est mise en demeure de livrer. »

## Article 1104

[Article 1104](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040794)
`,
};

const dot = `digraph G {
  x001 [label=<<table><tr><td>mise_en_demeure</td><td>true</td></tr></table>>, URL="https://catala.local/test_resolution.catala_fr#L8", style="filled"];
  x002 [label=<<table><tr><td>résolution_possible</td></tr><tr><td>mise_en_demeure</td></tr><tr><td>=</td></tr><tr><td>true</td></tr></table>>, URL="https://catala.local/resolution.catala_fr#L16", style="filled"];
  x003 [label=<<table><tr><td>Resolution.RésolutionUnilatérale</td></tr><tr><td>résolution_possible</td></tr><tr><td>true</td></tr></table>>, shape=plaintext];
  subgraph cluster_inputs { x001; }
  x001 -> x002 [style="solid"];
  x002 -> x003 [style="solid"];
}`;

const citations = [
  { origin: module.chemin, target: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032041472', quote: 'Le créancier peut, à ses risques et périls, résoudre le contrat par voie de notification.', status: 'passed', title: 'Code civil, article 1226', id: 'LEGIARTI000032041472' },
  { origin: module.chemin, target: '../../../pieces/lettre-jean-dupont.md', quote: 'Société Exemple SAS est mise en demeure de livrer.', status: 'failed' },
];

test('turns the trace into facts and rules written for a lawyer', () => {
  const model = reasoning(dot, [module], citations);
  assert.deepEqual(model.steps.map((step) => [step.kind, step.title, step.value, step.answer]), [
    ['fact', 'Mise en demeure', 'Vrai', false],
    ['rule', 'Résolution possible', 'Vrai', true],
  ]);
  const [fact, rule] = model.steps;
  assert.deepEqual(rule.parents, [fact.id]);
  assert.deepEqual(rule.sources.map((source) => [source.label, source.kind, source.title]), [['Article 1226', 'article', 'Code civil, article 1226']]);
  assert.match(rule.sources[0].quote, /résoudre le contrat/);
  assert.deepEqual(fact.sources.map((source) => [source.label, source.kind, source.status]), [['Pièce 2, lettre', 'piece', 'failed']]);
  assert.deepEqual(model.others.map((source) => source.label), ['Article 1104']);
  assert.equal(human('date_de_la_mise_en_demeure = false'), 'date de la mise en demeure = Faux');
  assert.equal(human('inexecution_grave et delai_respecte'), 'inexécution grave et délai respecté');
  assert.equal(human('resolution_possible'), 'résolution possible');
});

test('writes the rule, then its projection, then its justification', () => {
  const model = reasoning(dot, [module], citations);
  const document = new JSDOM(reasoningText(model)).window.document;
  const card = document.querySelector('[data-card]');
  assert.equal(card.querySelector('.pmc-kind').textContent, 'Prétention');
  assert.equal(card.querySelector('h3').textContent, 'Résolution possible');
  assert.match(card.querySelector('[data-part="rule"]').textContent, /Article 1226\s*Code civil/);
  assert.match(card.querySelector('[data-part="rule"]').textContent, /Le créancier peut, à ses risques et périls/);
  assert.match(card.querySelector('[data-part="rule"]').textContent, /Mise en demeure/);
  assert.equal(card.querySelector('[data-part="projection"] .pmc-value').textContent, 'Oui');
  assert.match(card.querySelector('[data-part="justification"]').textContent, /Mise en demeure Oui/);
  assert.match(card.querySelector('[data-part="justification"]').textContent, /lettre-jean-dupont\.md/);
  const link = card.querySelector('[data-part="rule"] [data-open-reference]');
  assert.equal(link.getAttribute('data-target'), 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032041472');
  assert.equal(link.getAttribute('data-origin'), module.chemin);
  assert.equal(link.getAttribute('data-id'), 'LEGIARTI000032041472');
  assert.match(document.body.textContent, /Autres sources citées/);
  const visible = document.cloneNode(true);
  visible.querySelectorAll('.pmc-native').forEach((detail) => detail.remove());
  assert.doesNotMatch(visible.body.textContent, /Étape|Niveau|catala|test_resolution|LEGIARTI000032041472/);
  const fact = new JSDOM(reasoningCard(model.steps[0], model)).window.document;
  assert.match(fact.body.textContent, /Citation non retrouvée dans la source/);
  assert.deepEqual(reasoningIssues(model).map((entry) => [entry.id, entry.title]), [[model.steps[0].id, 'Pièce 2, lettre']]);
});

test('keeps the argument readable and attaches references directly to rules and facts', () => {
  const model = reasoning(dot, [module], citations);
  const document = new JSDOM(reasoningSteps(model)).window.document;
  assert.ok(document.querySelector('.pmc-path > .pmc-line > .pmc-stop'));
  const rule = document.querySelector('[data-node="x002"]');
  const fact = document.querySelector('[data-node="x001"]');
  assert.ok(rule.querySelector('[data-part="law"] [data-kind="article"] [data-open-reference]'));
  assert.ok(fact.querySelector('[data-part="evidence"] [data-kind="piece"] [data-open-reference]'));
  assert.equal(rule.querySelector('[data-part="evidence"]'), null);
  assert.equal(fact.querySelector('[data-part="law"]'), null);
  assert.equal(document.querySelectorAll('.pmc-map-links, .pmc-columns, .pmc-application-table, [data-flow-anchor]').length, 0);
  assert.equal(rule.querySelector('.pmc-box-kind').textContent, 'Prétention');
  assert.equal(fact.dataset.kind, 'fact');
  assert.equal(rule.querySelector('.pmc-met'), null);
  const outcome = document.querySelector('.pmc-outcome');
  assert.equal(outcome.querySelector('.pmc-box-kind').textContent, 'Conclusion');
  assert.equal(outcome.querySelector('h3').textContent, 'Prétention fondée');
  assert.equal(outcome.dataset.state, 'ok');
  assert.match(fact.querySelector('.pmc-result .pmc-met').textContent, /^(?:Oui|Non)$/);
  assert.match(outcome.textContent, /Sous réserve de :.*1 citation introuvable/);
  assert.match(fact.querySelector('[data-part="evidence"]').textContent, /Citation non retrouvée/);
  assert.equal(document.querySelectorAll('[data-node][data-kind="origin"], [data-node][data-kind="action"]').length, 0);
  assert.match(document.querySelector('.pmc-unused').textContent, /Article 1104/);
  const otherQuote = citations.map((citation) => ({ ...citation, quote: 'Autre passage fictif.', status: 'passed' }));
  const clear = new JSDOM(reasoningSteps(reasoning(dot, [module], citations.map((citation) => ({ ...citation, status: 'passed' }))))).window.document.querySelector('.pmc-outcome').textContent;
  assert.match(clear, /Contrôle automatique : aucun fait indéterminé.*Il ne valide ni les faits ni l’analyse juridique\./);
  assert.doesNotMatch(clear, /Aucune réserve/);
  const unchecked = reasoning(dot, [module], otherQuote);
  assert.equal(unchecked.steps.find((step) => step.kind === 'fact').sources[0].status, '');
  assert.equal(reasoningSteps(reasoning('digraph G {}')), '');
});

test('uses the native position of an input to connect its piece without Concerne', () => {
  const file = { nom: 'test_resolution.catala_fr', chemin: '/dossiers/exemple/.piecemaker/catala/resolution/test_resolution.catala_fr', contenu: '> Usage de Resolution\n\n## Pièce fictive de réception\n[Pièce 2](../../../pieces/reception-fictive.md)\nCitation : « La demande a été reçue. »\n\n```catala\nchamp d\'application Scenario:\n  définition donnée égal à vrai\n```\n' };
  const homonym = { ...file, nom: 'autre/test_resolution.catala_fr', chemin: file.chemin.replace('/test_resolution', '/autre/test_resolution'), contenu: file.contenu.replace('reception-fictive.md', 'autre-piece-fictive.md') };
  const model = reasoning(dot.replace('test_resolution.catala_fr#L8', 'test_resolution.catala_fr#L9').replace('style="filled"];', 'tooltip="Pièce fictive de réception&#10;", style="filled"];'), [module, file, homonym]);
  const fact = model.steps.find((step) => step.kind === 'fact');
  assert.equal(fact.sources[0].target, '../../../pieces/reception-fictive.md');
  assert.match(fact.origins[0].headings.join(' '), /Pièce fictive de réception/);
  const graph = new JSDOM(reasoningSteps(model)).window.document;
  const factNode = graph.querySelector('[data-node="x001"]');
  assert.ok(factNode.querySelector('[data-target="../../../pieces/reception-fictive.md"]'));
  assert.equal(graph.querySelectorAll('[data-node][data-kind="origin"]').length, 0);
  assert.match(reasoningCard(fact, model), /reception-fictive\.md/);
});

test('builds a graph from native JSON when DOT is unavailable and preserves the applied rule and its exception', () => {
  const position = (line, heading) => ({ file: module.chemin, start: { line, character: 3 }, end: { line, character: 30 }, law_headings: [heading] });
  const rulePosition = (pos) => ({ filename: pos.file, start_line: pos.start.line, start_column: pos.start.character, end_line: pos.end.line, end_column: pos.end.character, law_headings: pos.law_headings });
  const base = position(16, 'Article 1226 du code civil');
  const exception = position(17, 'Exception fictive');
  const provenance = {
    trace: [{ element: { kind: 'scope_call', name: 'RésolutionUnilatérale', decl_pos: base }, pos: base, value: {}, trace: [
      { element: { kind: 'scope_var', name: 'mise_en_demeure', input: 'only_input', decl_pos: base }, pos: base, value: true },
      { element: { kind: 'scope_var', name: 'résolution_possible', output: true, decl_pos: base }, pos: base, value: false, trace: [{ element: { kind: 'exception' }, pos: exception, value: true }] },
    ] }],
    definitions: [{ fichier: module.chemin, scope: 'RésolutionUnilatérale', variable: 'résolution_possible', trees: [{ label: 'principe', rules: [{ pos: rulePosition(base) }], exceptions: [{ label: 'exception', rules: [{ pos: rulePosition(exception), condition_pos: rulePosition(exception), condition_text: 'mise_en_demeure' }], exceptions: [] }] }] }],
    dependencies: [{ fichier: module.chemin, intra_scopes: { RésolutionUnilatérale: { nodes: { 1: 'mise_en_demeure', 2: 'résolution_possible' }, edges: [{ from: 1, to: 2 }] } } }],
    issues: [],
  };
  const model = reasoning('digraph G {}', [module], [], undefined, provenance);
  const answer = model.steps.find((step) => step.answer);
  assert.equal(answer.value, 'Faux');
  assert.equal(answer.parents.length, 1);
  assert.ok(answer.origins.some((origin) => origin.label === 'principe' && !origin.selected));
  assert.ok(answer.origins.some((origin) => origin.label === 'exception' && origin.selected));
  const graph = new JSDOM(reasoningSteps(model)).window.document;
  const conclusion = graph.querySelector('.pmc-start');
  assert.equal(conclusion.dataset.kind, 'answer');
  assert.equal(graph.querySelector('.pmc-outcome').dataset.state, 'ko');
  assert.equal(graph.querySelector('.pmc-outcome h3').textContent, 'Prétention non fondée');
  assert.match(conclusion.querySelector('.pmc-proof').textContent, /Fondement à préciser/);
  const exceptionNode = graph.querySelector('.pmc-line > .pmc-stop > .pmc-step[data-kind="exception"]');
  assert.match(exceptionNode.querySelector('[data-part="overridden"]').textContent, /Principe écarté.*Article 1226/s);
  assert.equal(exceptionNode.querySelector('.pmc-box-kind').textContent, 'Exception');
  assert.equal(exceptionNode.querySelector('.pmc-met').textContent, 'Appliquée');
  assert.equal(exceptionNode.open, true);
  assert.match(exceptionNode.querySelector('[data-kind="article"][data-open-reference]').dataset.quote, /résoudre le contrat/);
  const condition = graph.querySelector(`[data-node="${exceptionNode.querySelector('.pmc-again [data-goto]').dataset.goto}"]`);
  assert.match(condition.querySelector('[data-part="evidence"]').textContent, /Société Exemple SAS est mise en demeure de livrer/);
  assert.ok(condition.querySelector('[data-part="evidence"] [data-kind="piece"]'));
  assert.doesNotMatch(graph.querySelector('.pmc-path').textContent, /Origine native|colonne|Autre définition/);
  assert.match(reasoningCard(answer, model), /appliquée au scénario/);
  assert.match(reasoningCard(answer, model), /autre règle/);
});

test('omits Catala records and the scenario block from the written reasoning', () => {
  const model = reasoning(`digraph G {
    x001 [label=<<table><tr><td>examen</td></tr><tr><td>ExamenFictif { -- état: Inconnu }</td></tr><tr><td>= {&quot;état&quot;:&quot;Inconnu&quot;}</td></tr></table>>];
    x002 [label=<<table><tr><td>constat</td></tr><tr><td>= ExamenFictif { -- état: Inconnu }</td></tr></table>>];
    x003 [label=<<table><tr><td>suite_possible</td></tr><tr><td>examen</td></tr><tr><td>= true</td></tr></table>>];
    x001 -> x003 [style="solid"];
  }`);
  const document = new JSDOM(reasoningText(model)).window.document;
  assert.match(document.body.textContent, /Examen.*Constat/s);
  assert.doesNotMatch(document.body.textContent, /Examen\s*Fictif|\{"état"|Dans ce scénario/i);
});

test('links a condition supplied to a Catala scope to the evidence in its caller', () => {
  const target = '../../../pieces/rapport.md';
  const quote = 'Le rapport constate une livraison inachevée.';
  const file = { ...module, contenu: `\`\`\`catala
  entrée livraison_constatée contenu booléen
  définition examen égal à livraison_constatée
  définition calcul égal à
    résultat de Examen avec {
      -- persistance: examen.qualification
    }
  entrée persistance contenu booléen
  définition décision égal à persistance
\`\`\`

## Pièce 1
Concerne : livraison_constatée
[Pièce 1](${target})
Citation : « ${quote} »
` };
  const position = (line, start = 3, end = line, character = 30) => ({ file: file.chemin, start: { line, character: start }, end: { line: end, character }, law_headings: [] });
  const variable = (name, line, properties = {}, trace = []) => ({ element: { kind: 'scope_var', name, decl_pos: position(line), ...properties }, pos: position(line), value: true, trace });
  const call = (name, pos, trace) => ({ element: { kind: 'scope_call', name, decl_pos: position(2) }, pos, value: {}, trace });
  const provenance = {
    trace: [call('Dossier', position(2), [
      variable('livraison_constatée', 2, { input: 'only_input' }),
      variable('examen', 3),
      variable('calcul', 4, { output: true }, [call('Examen', position(5, 5, 7, 6), [
        variable('persistance', 8, { input: 'only_input' }),
        variable('décision', 9, { output: true }),
      ])]),
    ])],
    definitions: [],
    dependencies: [{ fichier: file.chemin, intra_scopes: {
      Dossier: { nodes: { 1: 'livraison_constatée', 2: 'examen' }, edges: [{ from: 1, to: 2 }] },
      Examen: { nodes: { 1: 'persistance', 2: 'décision' }, edges: [{ from: 1, to: 2 }] },
    } }],
    issues: [],
  };
  const graph = new JSDOM(reasoningSteps(reasoning('', [file], [], undefined, provenance))).window.document;
  const condition = [...graph.querySelectorAll('[data-node]')].find((node) => node.querySelector('h3').textContent === 'Persistance');
  assert.equal(condition.dataset.kind, 'fact');
  assert.doesNotMatch(condition.textContent, /Pièce à rattacher/);
  const piece = condition.querySelector('[data-kind="piece"][data-open-reference]');
  assert.equal(piece.dataset.target, target);
  assert.equal(piece.dataset.quote, quote);
});

test('shows both outcomes of a shared rule with a single supporting branch', () => {
  const model = reasoning(`digraph G {
    x001 [label=<<table><tr><td>état_de_la_résolution</td><td>= Inconnu</td></tr></table>>];
    x002 [label=<<table><tr><td>résolution_établie</td><td>= false</td></tr></table>>];
    x003 [label=<<table><tr><td>résolution_encore_possible</td><td>= true</td></tr></table>>];
    x001 -> x002 [style="solid"];
    x001 -> x003 [style="solid"];
  }`);
  const graph = new JSDOM(reasoningSteps(model)).window.document;
  assert.match(graph.querySelector('.pmc-start').textContent, /Résolution encore possible/);
  assert.equal(graph.querySelector('.pmc-outcome').dataset.state, 'ok');
  assert.match(graph.querySelector('.pmc-others-map [data-node="x002"]').textContent, /Non remplie/);
  assert.equal(graph.querySelectorAll('[data-node="x001"]').length, 1);
});

test('presents each principal state once and keeps independent outputs visible', () => {
  const file = { ...module, contenu: `\`\`\`catala
champ d'application Exemple:
  définition état_principal égal à appréciation
  définition démontré égal à état_principal = Établi
  définition non_écarté égal à état_principal != Écarté
  définition montant_annexe égal à 42
\`\`\`
` };
  const position = (line) => ({ file: file.chemin, start: { line, character: 3 }, end: { line, character: 60 }, law_headings: [] });
  const output = (name, line, value) => ({ element: { kind: 'scope_var', name, output: true }, pos: position(line), value, trace: [{ element: { kind: 'exception' }, pos: position(line), value }] });
  for (const [state, established, notExcluded] of [['Établi', true, true], ['Inconnu', false, true], ['Écarté', false, false]]) {
    const provenance = {
      trace: [{ element: { kind: 'scope_call', name: 'Exemple' }, pos: position(2), trace: [
        output('état_principal', 3, state), output('démontré', 4, established),
        output('non_écarté', 5, notExcluded), output('montant_annexe', 6, 42),
      ] }],
      definitions: [], issues: [], dependencies: [{ fichier: file.chemin, intra_scopes: {
        Exemple: { nodes: { 1: 'état_principal', 2: 'démontré', 3: 'non_écarté' }, edges: [{ from: 1, to: 2 }, { from: 1, to: 3 }] },
      } }],
    };
    const model = reasoning('', [file], [], undefined, provenance);
    model.scope = 'Exemple';
    const document = new JSDOM(reasoningSteps(model)).window.document;
    assert.deepEqual([...document.querySelectorAll('[data-node]')].map((node) => node.querySelector('h3').textContent), ['État principal', 'Montant annexe']);
    assert.equal(document.querySelector('.pmc-start .pmc-box-kind').textContent, 'Prétention');
    assert.equal(document.querySelector('.pmc-outcome').dataset.state, { Établi: 'ok', Inconnu: 'warn', Écarté: 'ko' }[state]);
  }
});

test('shows the definition comment and qualification without printing the structure in either view', () => {
  const comment = 'Le rapport ne date pas le dernier constat.';
  const file = { ...module, contenu: `\`\`\`catala
champ d'application Exemple:
  ## Apprécier la persistance
  # ${comment}
  définition examen égal à ExamenDocumentaire { -- qualification: Inconnu -- éléments: [] }
\`\`\`
` };
  const model = reasoning(`digraph G {
    x001 [label=<<table><tr><td>examen</td></tr><tr><td>ExamenDocumentaire { -- qualification: Inconnu -- éléments: [] }</td></tr><tr><td>= {&quot;qualification&quot;:&quot;Inconnu&quot;,&quot;éléments&quot;:[true]}</td></tr></table>>, URL="https://catala.local/resolution.catala_fr#L5"];
  }`, [file]);
  for (const html of [reasoningSteps(model), reasoningText(model)]) {
    const document = new JSDOM(html).window.document;
    const card = document.querySelector('[data-card="x001"]');
    assert.ok(card.textContent.includes(comment));
    assert.match(document.body.textContent, /Inconnu|indéterminée/);
    assert.doesNotMatch(card.textContent, /ExamenDocumentaire|éléments:/);
  }
});

test('distinguishes statutes, case law and other references without treating a website as legal authority', () => {
  const file = { ...module, contenu: `${module.contenu}\n## Sources\nConcerne : résolution_possible\n[Décision fictive](https://www.legifrance.gouv.fr/juri/id/JURITEXT000000000001)\n[Documentation](https://example.org/explication)\n` };
  const graph = new JSDOM(reasoningSteps(reasoning(dot, [file], citations))).window.document;
  assert.ok(graph.querySelector('[data-open-reference][data-kind="article"]'));
  assert.match(graph.querySelector('[data-open-reference][data-kind="jurisprudence"]').textContent, /Décision fictive/);
  assert.match(graph.querySelector('[data-open-reference][data-kind="reference"]').textContent, /Documentation/);
  const webOnly = { ...module, contenu: '## Sources\nConcerne : résolution_possible\n[Documentation](https://example.org/explication)\n' };
  assert.match(reasoning(dot, [webOnly]).steps.find((step) => step.kind === 'rule').issue, /Aucun article ni aucune décision/);
});

test('shares supporting nodes and preserves authored questions, research and native test coverage', () => {
  const file = { ...module, contenu: `${module.contenu}\n## Question\nConcerne : résolution_possible\nQuestion : Peut-on retenir cette solution ?\nJustification : La demande dépend de la condition indiquée.\nÀ rechercher : Obtenir la preuve de réception.\nDémarche : 2026-11-08 | demande de pièce | vérifier la réception | réponse attendue\n` };
  const coverage = { scopes: [{ index: 0, name: 'AvecDemande' }, { index: 1, name: 'SansDemande' }], locations: [{ file: file.chemin, tree: [{ range: { start: { line: 15 }, end: { line: 15 } }, reached_by: [0, 1], subtree: [] }] }] };
  const model = reasoning(dot.replace('  x002 -> x003', '  x004 [label=<<table><tr><td>autre_solution</td></tr><tr><td>mise_en_demeure</td></tr><tr><td>= true</td></tr></table>>];\n  x001 -> x004 [style="solid"];\n  x002 -> x003'), [file], citations, coverage);
  const graph = new JSDOM(reasoningSteps(model)).window.document;
  assert.equal(graph.querySelectorAll('[data-node="x001"]').length, 1);
  assert.match(graph.querySelector('.pmc-again').textContent, /déjà exposé/);
  assert.equal(graph.querySelectorAll('[data-node="x002"]').length, 1);
  assert.equal(graph.querySelectorAll('[data-goto="x001"]').length > 0, true);
  assert.match(graph.querySelector('[data-node="x002"]').textContent, /Peut-on retenir cette solution/);
  assert.match(graph.querySelector('[data-node="x002"]').textContent, /Obtenir la preuve de réception/);
  const card = new JSDOM(reasoningCard(model.steps.find((step) => step.id === 'x002'), model)).window.document;
  assert.match(card.body.textContent, /Démarches effectuées.*réponse attendue/s);
  assert.match(card.body.textContent, /AvecDemande, SansDemande/);
});

test('keeps unknown and disputed facts open without changing their scenario values', () => {
  for (const [value, issue] of [['Inconnu ()', /non établi/], ['Contesté ()', /contesté/]]) {
    const model = reasoning(dot.replace('<td>true</td>', `<td>${value}</td>`), [module], citations);
    const fact = model.steps.find((step) => step.kind === 'fact');
    assert.equal(fact.value, value);
    assert.match(fact.issue, issue);
    const graph = new JSDOM(reasoningSteps(model)).window.document;
    assert.equal(graph.querySelector('.pmc-outcome').dataset.state, 'ok');
    assert.equal(graph.querySelector('.pmc-outcome h3').textContent, 'Prétention fondée');
    assert.match(graph.querySelector('.pmc-outcome').textContent, /Sous réserve de.*1 fait indéterminé/s);
    assert.equal(graph.querySelector('[data-node="x001"]').dataset.state, 'warn');
    assert.match(graph.querySelector('[data-node="x001"] .pmc-met').textContent, /^(?:Indéterminé|Contesté)$/);
  }
});

test('flags a rule without legal basis and escapes trace text', () => {
  const model = reasoning(`digraph G {
    x001 [label=<<table><tr><td>&lt;img src=x onerror=alert(1)&gt;</td></tr><tr><td>=</td></tr><tr><td>false</td></tr></table>>, URL="https://catala.local/autre.catala_fr#L3"];
  }`);
  assert.equal(model.steps[0].issue, 'Aucun article ni aucune décision rattaché à cette règle.');
  const document = new JSDOM(reasoningText(model) + reasoningSteps(model)).window.document;
  assert.equal(document.querySelectorAll('img, script, [onerror]').length, 0);
  assert.throws(() => reasoning('digraph G { x001 [label=<a>]; x002 [label=<b>]; x001 -> x002 [style="solid"]; x002 -> x001 [style="solid"]; }'), /cycle/);
});

test('follows the depth of the Catala rules and separates exceptions', () => {
  const model = reasoning(`digraph G {
    x001 [label=<<table><tr><td>inexécution</td><td>true</td></tr></table>>, style="filled"];
    x002 [label=<<table><tr><td>force_majeure</td><td>false</td></tr></table>>, style="filled"];
    x003 [label=<<table><tr><td>inexecution_grave</td></tr><tr><td>inexécution</td></tr><tr><td>=</td></tr><tr><td>true</td></tr></table>>];
    x004 [label=<<table><tr><td>résolution_possible</td></tr><tr><td>inexécution_grave et non force_majeure</td></tr><tr><td>=</td></tr><tr><td>true</td></tr></table>>];
    subgraph cluster_inputs { x001; x002; }
    x001 -> x003 [style="solid"];
    x003 -> x004 [style="solid"];
    x002 -> x004 [style="solid"];
  }`);
  const document = new JSDOM(reasoningSteps(model)).window.document;
  assert.equal(document.querySelector('.pmc-start').dataset.node, 'x004');
  assert.deepEqual([...document.querySelectorAll('.pmc-line > .pmc-stop > .pmc-step')].map((node) => node.dataset.node), ['x003', 'x002']);
  assert.deepEqual([...document.querySelectorAll('.pmc-overview button')].map((button) => button.dataset.goto), ['#1', '#2', '#end']);
  assert.match(document.querySelector('[data-outcome="x004"]').textContent, /Prétention fondée.*2 preuves manquantes/s);
  const exclusion = document.querySelector('[data-node="x002"]');
  assert.equal(exclusion.querySelector('.pmc-box-kind').textContent, 'Ne doit pas être remplie');
  assert.equal(exclusion.querySelector('.pmc-met').textContent, 'Non');
  assert.equal(exclusion.dataset.state, 'ok');
  assert.match(exclusion.querySelector('.pmc-proof').textContent, /Pièce à rattacher/);
  assert.equal(document.querySelectorAll('[data-node="x001"]').length, 1);
  const qualification = document.querySelector('[data-node="x003"]');
  assert.match(qualification.querySelector('h3').textContent, /Inexécution grave/);
  assert.match(qualification.querySelector('.pmc-met').textContent, /Remplie/);
  assert.match(qualification.querySelector('.pmc-proof').textContent, /Fondement à préciser/);
  assert.match(qualification.querySelector('[data-node="x001"]').textContent, /Pièce à rattacher/);
  const card = new JSDOM(reasoningText(model)).window.document.querySelector('[data-card="x004"]');
  assert.match(card.querySelector('[data-part="rule"]').textContent, /Non\s*Force majeure/);
  assert.match(card.querySelector('[data-part="projection"]').textContent, /Les conditions sont remplies/);
});

test('preserves a conditional dependency without claiming that a dashed link proves an exception', () => {
  const model = reasoning(`digraph G {
    x009 [label=<<table><tr><td colspan="2">Demo.Resolution</td></tr><tr><td>resolution_possible</td><td>false</td></tr></table>>, URL="https://catala.local/demo.catala_fr#L9", shape=plaintext];
    x010 [label=<<table><tr><td><b>resolution_possible</b></td></tr><tr><td><b>= false</b></td></tr></table>>, URL="https://catala.local/demo.catala_fr#L31", style="filled"];
    x011 [label=<<table><tr><td><b>force_majeure</b></td></tr><tr><td><b>= true</b></td></tr></table>>, URL="https://catala.local/test_demo.catala_fr#L13", style="filled"];
    subgraph cluster_inputs { x011; }
    x010 -> x009 [style="solid"];
    x011 -> x010 [style="dashed", color="#FF7700"];
  }`);
  assert.equal(model.steps.find((step) => step.kind === 'rule').conditional, true);
  const document = new JSDOM(reasoningText(model)).window.document;
  const card = document.querySelector('[data-card="x010"]');
  assert.match(card.querySelector('[data-part="rule"]').textContent, /condition d’application/);
  assert.match(card.querySelector('[data-part="projection"]').textContent, /Non/);
  assert.match(card.querySelector('[data-part="justification"]').textContent, /Force majeure Oui/);
  const graph = new JSDOM(reasoningSteps(model)).window.document;
  assert.equal(graph.querySelector('[data-outcome="x010"]').dataset.state, 'ko');
  assert.equal(graph.querySelector('[data-outcome="x010"] h3').textContent, 'Prétention non fondée');
  assert.equal(graph.querySelector('[data-node="x011"] .pmc-met').textContent, 'Oui');
  assert.ok(graph.querySelector('.pmc-line > .pmc-stop > [data-node="x011"]'));
  assert.equal(graph.querySelectorAll('[data-kind="exception"][data-node]').length, 0);
});

test('reads the article extract and the piece attributes in the qualification card without mixing nearby sources', () => {
  const content = [
    '## Séances constatées',
    '[presence-fictive.md](pieces/presence-fictive.md)',
    '« Jean Dupont a participé à quatre séances. »',
    '',
    '```catala-metadata',
    "déclaration champ d'application Attribution:",
    '  entrée séances_constatées contenu entier',
    '```',
    '',
    '## Autre article | LEGIARTI000000000009',
    '« Passage d\'un autre article fictif. »',
    '',
    '## Article 1 | LEGIARTI000000000001',
    '« La participation doit atteindre trois séances. »',
    '',
    '```catala',
    "champ d'application Attribution:",
    '  définition participation_suffisante égal à séances_constatées >= 3',
    '  définition prime_due égal à participation_suffisante',
    '```',
    '## Références',
    '[Article 1 du règlement fictif](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000000000001)',
  ].join('\n');
  const model = reasoning(`digraph G {
    x001 [label=<<table><tr><td>séances_constatées</td><td>4</td></tr></table>>, URL="https://catala.local/demo.catala_fr#L6"];
    x002 [label=<<table><tr><td>participation_suffisante</td></tr><tr><td>séances_constatées &gt;= 3</td></tr><tr><td>=</td></tr><tr><td>true</td></tr></table>>, URL="https://catala.local/demo.catala_fr#L17"];
    x003 [label=<<table><tr><td>prime_due</td></tr><tr><td>participation_suffisante</td></tr><tr><td>=</td></tr><tr><td>true</td></tr></table>>, URL="https://catala.local/demo.catala_fr#L18"];
    x001 -> x002 [style="solid"];
    x002 -> x003 [style="solid"];
  }`, [{ nom: 'demo.catala_fr', chemin: '/dossier/demo.catala_fr', contenu: content }], [{ origin: '/dossier/demo.catala_fr', target: 'pieces/presence-fictive.md', quote: 'Jean Dupont a participé à quatre séances.', status: 'passed' }]);
  assert.equal(model.steps.find((step) => step.id === 'x001').kind, 'fact');
  const document = new JSDOM(reasoningSteps(model)).window.document;
  const card = document.querySelector('[data-node="x002"]');
  const fact = document.querySelector('[data-node="x001"]');
  assert.match(card.querySelector('[data-part="law"] q').textContent, /trois séances/);
  assert.equal(card.querySelector('.pmc-calculation').textContent, '« Séances constatées » ≥ 3');
  assert.equal(fact.querySelector('.pmc-value').textContent, '4');
  assert.match(fact.querySelector('[data-part="evidence"] [data-quote]').dataset.quote, /quatre séances/);
  assert.equal(card.querySelector(':scope > .pmc-step-body > [data-part="evidence"]'), null);
  assert.doesNotMatch(card.textContent, /Autre article/);
  assert.equal(document.querySelectorAll('a').length, 0);
  assert.doesNotMatch(document.querySelector('.pmc-path').textContent, /https?:|\.\.\//);
  const documentButton = fact.querySelector('[data-part="evidence"] [data-open-reference]');
  assert.equal(documentButton.tagName, 'BUTTON');
  assert.equal(documentButton.textContent, 'presence-fictive.md');
  assert.equal(documentButton.getAttribute('type'), 'button');
  assert.ok(!documentButton.title.includes('http'));
  assert.equal(card.querySelector('[data-part="law"] [data-open-reference]').textContent, 'Article 1 du règlement fictif');
});

test('names the claim by the declared objective, with its conclusion below, then shows each cited document by its title and quote inside its box', () => {
  const titled = citations.map((citation) => citation.target.endsWith('.md') ? { ...citation, status: 'passed', title: 'Pièce 2 — Lettre de mise en demeure' } : citation);
  const document = new JSDOM(reasoningSteps(reasoning(dot, [{ ...module, contenu: `${module.contenu}\nObjectif : Obtenir la résolution du contrat\n` }], titled))).window.document;
  const goal = document.querySelector('.pmc-start[data-kind="answer"]');
  assert.equal(goal.querySelector('.pmc-box-kind').textContent, 'Prétention');
  assert.equal(goal.querySelector('h3').textContent, 'Obtenir la résolution du contrat');
  assert.equal(document.querySelector('.pmc-outcome .pmc-box-kind').textContent, 'Conclusion');
  assert.equal(document.querySelector('[data-part="objective"]'), null);
  const law = document.querySelector('[data-node="x002"] [data-part="law"]');
  assert.match(law.querySelector('[data-kind="article"] q').textContent, /résoudre le contrat/);
  const piece = document.querySelector('[data-node="x001"] [data-part="evidence"] li');
  assert.equal(piece.querySelector('[data-open-reference]').textContent, 'Pièce 2 — Lettre de mise en demeure');
  assert.match(piece.querySelector('q').textContent, /mise en demeure de livrer/);
  assert.equal(document.querySelectorAll('[data-node="x001"] [data-part="law"]').length, 0);
  assert.equal(document.querySelectorAll('[data-node="x002"] q').length, 1);
  const undeclared = new JSDOM(reasoningSteps(reasoning(dot, [module], citations))).window.document;
  assert.equal(undeclared.querySelector('.pmc-start[data-kind="answer"] .pmc-box-kind').textContent, 'Prétention');
  assert.doesNotMatch(undeclared.body.textContent, /Objectif à déclarer/);
});

test('titles each box with its ## heading and flags a title without a past participle', () => {
  const file = { ...module, contenu: module.contenu.replace('  définition résolution_possible', '  ## Résolution du contrat notifiée\n  définition résolution_possible') };
  const document = new JSDOM(reasoningSteps(reasoning(dot, [file], citations))).window.document;
  assert.equal(document.querySelector('[data-node="x002"] [data-part="law"] h3'), null);
  assert.equal(document.querySelector('[data-node="x002"] h3').textContent, 'Résolution du contrat notifiée');
  const untitled = new JSDOM(reasoningSteps(reasoning(dot, [module], citations))).window.document;
  assert.equal(untitled.querySelectorAll('[data-warning="participle"]').length, 0);
  assert.equal(untitled.querySelector('[data-node="x002"] h3').textContent, 'Résolution possible');
});

test('shows an appeal under a decision with a button that opens it through its parent decision', () => {
  const appealed = citations.map((citation) => citation.target.endsWith('LEGIARTI000032041472') ? { ...citation, recours: [{ id: 'JURITEXT000000000009', date: '2026-05-06', juridiction: 'Cour de cassation' }] } : citation);
  const card = (list) => { const model = reasoning(dot, [module], list); return new JSDOM(reasoningCard(model.steps.find((step) => step.id === 'x002'), model)).window.document; };
  const document = card(appealed);
  const item = [...document.querySelectorAll('.pmc-sources li')].find((entry) => /Non rendue en dernier ressort/.test(entry.textContent));
  assert.match(item.textContent, /Non rendue en dernier ressort, voir Cour de cassation, 2026-05-06/);
  const button = item.querySelector('button[data-open-reference][data-id="JURITEXT000000000009"]');
  assert.equal(button.getAttribute('data-parent'), 'LEGIARTI000032041472');
  assert.equal(button.textContent, 'Cour de cassation, 2026-05-06');
  const plain = card(citations);
  assert.doesNotMatch(plain.body.textContent, /Non rendue en dernier ressort/);
  assert.equal(plain.querySelectorAll('[data-parent]').length, 0);
});

test('represents a contract: stipulation, effect, clauses as sources and hypotheses without pieces', () => {
  const contenu = [
    '> Module Maintenance',
    '',
    '```catala-metadata',
    "déclaration champ d'application Pénalité:",
    '  contexte retard condition',
    '  contexte force_majeure condition',
    '  résultat pénalité_due contenu argent',
    '```',
    '',
    '# Contrat de maintenance',
    '',
    '## Article 5 — Pénalités de retard',
    '',
    '« Tout retard ouvre droit à une pénalité de 500 €. »',
    '',
    '```catala',
    "champ d'application Pénalité:",
    '  étiquette pénalité_contractuelle',
    '  définition pénalité_due égal à si retard alors 500 € sinon 0 €',
    '```',
  ].join('\n');
  const file = { nom: 'maintenance.catala_fr', chemin: '/dossier/maintenance.catala_fr', contenu };
  const dot = `digraph G {
    x001 [label=<<table><tr><td>retard</td><td>true</td></tr></table>>, URL="https://catala.local/maintenance.catala_fr#L5", style="filled"];
    x002 [label=<<table><tr><td>pénalité_due</td></tr><tr><td>si retard alors 500 € sinon 0 €</td></tr><tr><td>=</td></tr><tr><td>500 €</td></tr></table>>, URL="https://catala.local/maintenance.catala_fr#L19", style="filled"];
    subgraph cluster_inputs { x001; }
    x001 -> x002 [style="solid"];
  }`;
  const model = reasoning(dot, [file], [], undefined, undefined, 'transactional');
  assert.equal(model.mode, 'transactional');
  const rule = model.steps.find((step) => step.id === 'x002');
  const clause = rule.sources.find((source) => source.kind === 'clause');
  assert.match(clause.label, /Article 5 — Pénalités de retard/);
  assert.match(clause.quote, /pénalité de 500 €/);
  assert.equal(rule.issue ?? '', '');
  const graph = new JSDOM(reasoningSteps(model)).window.document;
  const goal = graph.querySelector('.pmc-start[data-node="x002"]');
  assert.equal(goal.querySelector('.pmc-box-kind').textContent, 'Stipulation');
  assert.match(goal.querySelector('[data-part="law"] [data-kind="clause"]').textContent, /Article 5/);
  const effect = graph.querySelector('.pmc-outcome');
  assert.equal(effect.querySelector('.pmc-box-kind').textContent, 'Effet');
  assert.equal(effect.querySelector('h3').textContent, '500 €');
  const hypothesis = graph.querySelector('[data-node="x001"]');
  assert.equal(hypothesis.querySelector('.pmc-met').textContent, 'Oui');
  assert.equal(hypothesis.querySelector('.pmc-proof'), null, 'a contract hypothesis needs no piece');
  assert.doesNotMatch(graph.body.textContent, /Pièce à rattacher|Prétention|Conclusion/);
  const text = new JSDOM(reasoningText(model)).window.document;
  assert.doesNotMatch(text.body.textContent, /Prétention|Pièce à rattacher/);
});


test('forks a « selon » condition into lanes and stops the path at the refuted step', () => {
  const contenu = [
    '> Module Vote', '', '```catala-metadata',
    'déclaration énumération Voie:', '  -- VoteAvant', '  -- VoteAprès', '',
    "déclaration champ d'application Vote:",
    '  entrée engagement contenu booléen',
    '  entrée voie contenu Voie',
    '  entrée vote_avant contenu booléen',
    '  entrée vote_après contenu booléen',
    '  entrée impayé contenu booléen',
    '  interne vote_favorable contenu booléen',
    '  résultat indemnité_due contenu booléen',
    '```', '', '```catala',
    "champ d'application Vote:",
    '  définition vote_favorable égal à selon voie sous forme -- VoteAvant : vote_avant -- VoteAprès : vote_après',
    '```', '', '```catala',
    "champ d'application Vote:",
    '  définition indemnité_due égal à engagement et vote_favorable et impayé',
    '```',
  ].join('\n');
  const line = (text) => contenu.split('\n').findIndex((entry) => entry.includes(text)) + 1;
  const dot = `digraph G {
    x001 [label=<<table><tr><td>engagement</td><td>true</td></tr></table>>];
    x002 [label=<<table><tr><td>voie</td><td>VoteAprès</td></tr></table>>];
    x003 [label=<<table><tr><td>vote_avant</td><td>true</td></tr></table>>];
    x004 [label=<<table><tr><td>vote_après</td><td>false</td></tr></table>>];
    x005 [label=<<table><tr><td>impayé</td><td>true</td></tr></table>>];
    x006 [label=<<table><tr><td>vote_favorable</td></tr><tr><td>= false</td></tr></table>>, URL="https://catala.local/vote.catala_fr#L${line('définition vote_favorable')}"];
    x007 [label=<<table><tr><td>indemnité_due</td></tr><tr><td>engagement et vote_favorable et impayé</td></tr><tr><td>= false</td></tr></table>>, URL="https://catala.local/vote.catala_fr#L${line('définition indemnité_due')}"];
    subgraph cluster_inputs { x001; x002; x003; x004; x005; }
    x002 -> x006; x004 -> x006; x001 -> x007; x006 -> x007; x005 -> x007;
  }`;
  const model = reasoning(dot, [{ nom: 'vote.catala_fr', chemin: '/dossier/vote.catala_fr', contenu }]);
  const document = new JSDOM(reasoningSteps(model)).window.document;
  const stops = [...document.querySelectorAll('.pmc-line > .pmc-stop')];
  assert.deepEqual(stops.map((stop) => stop.dataset.state), ['ok', 'ko', 'ok', 'ko']);
  assert.deepEqual(stops.map((stop) => 'out' in stop.dataset), [false, false, true, false]);
  assert.match(stops[1].querySelector('.pmc-exit[data-hit]').textContent, /Prétention non fondée/);
  const lanes = [...stops[1].querySelectorAll('.pmc-lane')];
  assert.equal(lanes.length, 2);
  assert.deepEqual(lanes.map((entry) => 'active' in entry.dataset), [false, true]);
  assert.equal(document.querySelector('.pmc-outcome [data-goto="#2"]').textContent, '2. Vote favorable');
  assert.ok(document.querySelector('.pmc-overview li:nth-child(3)').hasAttribute('data-out'));
});
