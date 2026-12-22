import type { Clause, Origin, Reasoning, Source, Step } from './graph.js';
import { definitionOf, parseExpression, referencesOf, type Expression, type Truth } from './catala-expression.js';
import { bare, container, display, escape, formula, modeOf, plural, proofOf, prose, structured, tone, WORDS } from './reasoning-map.js';

type Exception = { origin: Origin; condition: Expression | null; when: string; met: Truth };
type Station = { step?: Step; expression?: Expression; negated: boolean; state: Truth; title: string; exit: string; alias: string[] };

const MARKS: Record<Truth, string> = { ok: '✓', ko: '✕', warn: '?', '': '•' };
const FLIPPED: Record<Truth, Truth> = { ok: 'ko', ko: 'ok', warn: 'warn', '': '' };
const fold = (name: string) => name.normalize('NFC').toLocaleLowerCase('fr');
const identity = (source: Source) => `${source.target}\n${source.quote}`;
const boolean = (step: Step) => /^(?:vrai|faux)$/i.test(bare(step.value));
const legal = (source: Source) => source.kind !== 'origin' && source.kind !== 'piece';

export function reasoningPath(model: Reasoning, human: (text: string) => string, sourceLink: (source: Source) => string) {
  const shown = model.steps.filter((step) => !container(step));
  if (!shown.length) return '';
  const mode = modeOf(model);
  const words = WORDS[mode];
  const steps = new Map(shown.map((step) => [step.id, step]));
  const named = new Map(shown.filter((step) => step.name).map((step) => [fold(step.name), step]));
  const find = (name: string) => named.get(fold(name));
  const truth = (step: Step): Truth => {
    const value = tone(step);
    return /^vrai$/i.test(bare(step.value)) ? 'ok' : /^faux$/i.test(bare(step.value)) ? 'ko' : value === 'neutral' ? '' : value;
  };
  const open = (step: Step) => truth(step) === 'warn';
  const parentsOf = (step: Step) => step.parents.map((id) => steps.get(id)).filter((parent): parent is Step => Boolean(parent) && parent !== step);

  const fromClause = (clause: Clause): Expression => clause.kind === 'leaf'
    ? { kind: 'leaf', text: clause.text, refs: clause.refs.map((id) => steps.get(id)).filter((step): step is Step => Boolean(step)), ref: steps.get(clause.ref) }
    : clause.kind === 'not' ? { kind: 'not', member: fromClause(clause.members[0]) }
    : { kind: clause.kind, members: clause.members.map(fromClause) };
  const expressions = new Map<string, Expression | null>();
  const expressionOf = (step: Step) => {
    if (!expressions.has(step.id)) {
      const written = step.clause ? fromClause(step.clause) : step.kind === 'rule' ? definitionOf(step, find) : null;
      expressions.set(step.id, written && referencesOf(written).some((entry) => entry !== step) ? written : null);
    }
    return expressions.get(step.id)!;
  };
  const constant = (expression: Expression) => expression.kind === 'leaf' && !expression.refs.length ? expression.text : null;
  const met = (expression: Expression): Truth => {
    if (expression.kind === 'leaf') return expression.ref ? truth(expression.ref) : '';
    if (expression.kind === 'not') return FLIPPED[met(expression.member)];
    if (expression.kind === 'if') { const chosen = branchOf(expression); return chosen ? met(chosen) : ''; }
    if (expression.kind === 'match') { const chosen = caseOf(expression); return chosen ? met(chosen.value) : ''; }
    const members = expression.members.map(met);
    const [decisive, neutral]: Truth[] = expression.kind === 'all' ? ['ko', 'ok'] : ['ok', 'ko'];
    return members.includes(decisive) ? decisive : members.every((entry) => entry === neutral) ? neutral : members.includes('warn') ? 'warn' : '';
  };
  const valueOf = (expression: Expression): string | null => {
    if (expression.kind === 'leaf') return expression.ref ? expression.ref.value : expression.refs.length ? null : human(expression.text);
    if (expression.kind === 'if') { const chosen = branchOf(expression); return chosen ? valueOf(chosen) : null; }
    if (expression.kind === 'match') { const chosen = caseOf(expression); return chosen ? valueOf(chosen.value) : null; }
    return null;
  };
  const branchOf = (expression: Extract<Expression, { kind: 'if' }>) => ({ ok: expression.then, ko: expression.otherwise } as Partial<Record<Truth, Expression>>)[met(expression.condition)];
  const caseOf = (expression: Extract<Expression, { kind: 'match' }>) => {
    const value = valueOf(expression.subject);
    return value === null ? undefined : expression.cases.find((entry) => fold(human(entry.name)) === fold(value));
  };
  const exceptionsOf = (step: Step): Exception[] => {
    const definitions = step.origins.filter((origin) => origin.role === 'definition');
    return definitions.filter((origin) => origin.overrides).map((origin) => {
      const written = step.origins.filter((entry) => entry.role === 'condition' && entry.overrides === origin.key && entry.expression).map((entry) => entry.expression);
      const condition = written.length === 1 ? parseExpression(written[0], find) : null;
      const principle = definitions.find((entry) => entry.key === origin.overrides);
      const judged = condition ? met(condition) : '';
      return { origin, condition, when: prose(written.map(human).join(' ; '), human), met: judged || (origin.selected && !principle?.selected ? 'ok' : origin.selected ? '' : 'ko') };
    });
  };
  const live = (step: Step): Step[] => {
    const visit = (expression: Expression): Step[] => {
      if (expression.kind === 'if') { const chosen = branchOf(expression); return [...referencesOf(expression.condition), ...(chosen ? visit(chosen) : [...visit(expression.then), ...visit(expression.otherwise)])]; }
      if (expression.kind === 'match') { const chosen = caseOf(expression); return [...referencesOf(expression.subject), ...(chosen ? visit(chosen.value) : expression.cases.flatMap((entry) => visit(entry.value)))]; }
      if (expression.kind === 'not') return visit(expression.member);
      if (expression.kind === 'leaf') return expression.refs;
      const decisive = expression.members.filter((member) => met(member) === (expression.kind === 'all' ? 'ko' : 'ok'));
      return (decisive.length ? decisive : expression.members).flatMap(visit);
    };
    const expression = expressionOf(step);
    if (!expression) return parentsOf(step);
    const written = new Set(referencesOf(expression));
    return [...new Set([...visit(expression), ...parentsOf(step).filter((parent) => !written.has(parent))])];
  };
  const upstream = (entry: Step[]) => {
    const found = new Set<Step>();
    const queue = [...entry];
    while (queue.length) {
      const step = queue.shift()!;
      if (found.has(step)) continue;
      found.add(step);
      queue.push(...live(step));
    }
    return [...found];
  };

  const dependencies = new Set(shown.flatMap((step) => [...parentsOf(step), ...(step.clause ? referencesOf(fromClause(step.clause)) : [])].filter((parent) => parent !== step)));
  const rules = shown.filter((step) => step.kind === 'rule');
  const candidates = [...(rules.length ? rules : shown)].sort((a, b) => Number(a.answer) - Number(b.answer) || a.level - b.level);
  const roots = candidates.filter((step) => !dependencies.has(step));
  const states = rules.filter((state) => state.outputScope && (!model.scope || state.outputScope === model.scope) && /^(?:Établi|Inconnu|Écarté)$/.test(state.value)).flatMap((state) => {
    const matches = (comparison: string, expected: boolean) => roots.find((result) => !result.clause && result.parents.length === 1 && result.parents[0] === state.id
      && result.outputScope === state.outputScope && result.value === (expected ? 'Vrai' : 'Faux')
      && formula(result, human).replace(/^\((.*)\)$/, '$1').trim() === `${human(state.name)} ${comparison}`);
    const established = matches('= Établi', state.value === 'Établi');
    const notExcluded = matches('!= Écarté', state.value !== 'Écarté');
    return established && notExcluded ? [{ state, results: [established, notExcluded] }] : [];
  });
  const principal = states.length === 1 ? states[0] : undefined;
  const goal = principal?.state ?? roots.find((step) => step.answer) ?? roots.at(-1) ?? candidates.at(-1)!;
  const summarized = principal?.results ?? [];
  const verdict = tone(goal) !== 'neutral' || boolean(goal);
  const outcomeLabel = (state: Truth) => ({ ok: words.yes, ko: words.no, warn: words.open, '': '' })[state];
  const resultLabel = (value: string | null) => {
    if (value === null) return '';
    const step = { ...goal, value } as Step;
    return verdict ? outcomeLabel(truth(step)) || display(step) : display(step);
  };

  const rendered = new Set<string>();
  const verdictTag = (state: Truth, label: string) => label ? `<span class="pmc-met pmc-${state || 'neutral'}" data-met="${state}">${escape(label)}</span>` : '';
  const conditionLabel = (state: Truth) => ({ ok: 'Remplie', ko: 'Non remplie', warn: 'Indéterminée', '': '' })[state];
  const answer = (step: Step, state: Truth) => {
    if (step.kind === 'fact') {
      const label = open(step) ? (/\b(?:Disputé|Contesté)/i.test(step.value) ? 'Contesté' : words.factOpen) : boolean(step) ? (truth(step) === 'ok' ? 'Oui' : 'Non') : '';
      return label ? verdictTag(open(step) ? 'warn' : '', label) : `<span class="pmc-value">${escape(display(step))}</span>`;
    }
    const own = boolean(step) || /^(?:Confirmé|Établi|Réfuté|Écarté|Inconnu|Indéterminé|null|None|)$/i.test(bare(step.value)) ? '' : display(step);
    return `${own ? `<span class="pmc-value">${escape(own)}</span>` : ''}${verdictTag(state, conditionLabel(state))}`;
  };
  const badge = (step: Step) => { const proof = proofOf(step, model); return proof ? `<span class="pmc-proof" data-proof="${proof.state}">${escape(proof.text)}</span>` : ''; };
  const documents = (sources: Source[], part: string) => sources.length ? `<ul class="pmc-docs" data-part="${part}">${sources.map((source) => `<li data-kind="${escape(source.kind)}">${sourceLink(source)}${source.quote ? `<q>${escape(source.quote)}</q>` : '<span class="pmc-warn">Citation exacte à indiquer</span>'}${source.status === 'failed' ? '<span class="pmc-warn">Citation non retrouvée dans le document</span>' : ''}</li>`).join('')}</ul>` : '';
  const quoted = (step?: Step) => step ? `« ${step.title} »` : '';
  const say = (expression: Expression): string => {
    if (expression.kind === 'leaf') return expression.ref ? expression.ref.title : prose(expression.text, (word) => quoted(find(word)) || human(word));
    if (expression.kind === 'not') return `Non : ${say(expression.member)}`;
    if (expression.kind === 'if') return `Si ${expression.condition.kind === 'leaf' && quoted(expression.condition.ref) || say(expression.condition)} : ${say(expression.then)} ; sinon : ${say(expression.otherwise)}`;
    if (expression.kind === 'match') return `Selon ${say(expression.subject)}`;
    return expression.members.map(say).join(expression.kind === 'all' ? ' et ' : ' ou ');
  };
  const resolved = (expression: Expression): boolean => expression.kind === 'leaf' ? Boolean(expression.ref) : expression.kind === 'not' ? resolved(expression.member) : expression.kind === 'all' || expression.kind === 'any' ? expression.members.every(resolved) : false;
  const calculation = (step: Step) => {
    if (step.kind !== 'rule') return '';
    const expression = expressionOf(step);
    if (step.clause && !structured(step.value)) return expression && !resolved(expression) ? say(expression) : '';
    const written = formula(step, human) || (expression?.kind === 'if' && tone(step) === 'neutral' ? say(expression) : '');
    return !/\s/.test(written) || written.replace(/\s/g, '') === display(step).replace(/\s/g, '') ? '' : written;
  };
  const link = (step: Step) => `<button type="button" class="pmc-text-action" data-goto="${step.id}">${escape(step.title)}</button>`;
  const nested = (entries: Step[]) => {
    const facts = entries.filter((step) => step.kind === 'fact');
    const others = entries.filter((step) => step.kind !== 'fact');
    return `${facts.length ? `<h4>${mode === 'transactional' ? 'Les hypothèses' : 'Les faits'}</h4><ul class="pmc-facts">${facts.map((step) => `<li>${node(step)}</li>`).join('')}</ul>` : ''}${others.length ? `<h4>${others.every((step) => truth(step) === '') ? 'Les calculs' : facts.length ? 'Les autres conditions' : 'Les conditions'}</h4>${others.map((step) => node(step)).join('')}` : ''}`;
  };
  const describe = (origin: Origin) => `<p>${escape(origin.title || origin.label && human(origin.label) || origin.headings.at(-1) || 'Définition sans titre')}</p>`;
  const references = (origin: Origin) => { const sources = origin.sources.filter(legal); return sources.length ? `<div class="pmc-map-refs">${sources.map(sourceLink).join('')}</div>` : ''; };
  const exceptionBlocks = (step: Step) => exceptionsOf(step).map(({ origin, when, met: state, condition }) => {
    const principle = state === 'ok' ? step.origins.find((entry) => entry.role === 'definition' && entry.key === origin.overrides) : undefined;
    const whenLine = when ? `<p class="pmc-muted">Si ${escape(when)}</p>` : '';
    return `${principle ? `<div class="pmc-overridden" data-part="overridden"><span class="pmc-box-kind">${words.overridden}</span>${describe(principle)}${references(principle)}</div>` : ''}<div class="pmc-overridden" data-part="${state === 'ok' ? 'applied' : state === 'ko' ? 'unused' : 'possible'}"><span class="pmc-box-kind">${state === 'ko' ? words.unused : words.exception}</span>${describe(origin)}${whenLine}${references(origin)}</div>${condition ? nested(referencesOf(condition)) : ''}`;
  }).join('');
  const lane = (kind: string, title: string, active: boolean, state: Truth, body: string, result: string) => `<li class="pmc-lane" data-state="${state}"${active ? ' data-active' : ''}><span class="pmc-box-kind">${kind}</span><h4>${escape(title)}</h4>${result ? `<p class="pmc-lane-result">${active ? '' : 'Donnerait : '}${result}</p>` : ''}${body}</li>`;
  const laneOf = (kind: string, title: string, active: boolean, expression: Expression, alone = false) => {
    const value = valueOf(expression);
    const state = value === null ? met(expression) : truth({ ...goal, kind: 'rule', type: '', value } as Step);
    const result = value === null ? conditionLabel(state) : conditionLabel(state) || display({ ...goal, name: '', title: '', type: '', ...(expression.kind === 'leaf' ? expression.ref : {}), value } as Step);
    return lane(kind, title, active, active ? state : '', alone ? '' : nested(referencesOf(expression)), escape(result));
  };
  const chosenKind = mode === 'transactional' ? 'Voie du cas de figure' : 'Voie du scénario';
  const fork = (expression: Expression, owner?: Step): string => {
    if (expression.kind === 'match') {
      const chosen = caseOf(expression);
      return `<h4>Les voies possibles</h4><ul class="pmc-lanes">${expression.cases.map((entry) => laneOf(entry === chosen ? chosenKind : 'Autre voie', human(entry.name), entry === chosen, entry.value)).join('')}</ul>${nested(referencesOf(expression.subject))}`;
    }
    if (expression.kind === 'any') return `<h4>Une seule de ces conditions suffit</h4><ul class="pmc-lanes">${expression.members.map((member) => {
      const active = met(member) === 'ok';
      return laneOf(active ? 'Condition retenue' : 'Autre condition', say(member), active, member);
    }).join('')}</ul>`;
    if (expression.kind !== 'if') return '';
    const equal = [expression.then, expression.otherwise].filter((entry) => valueOf(entry) !== null && valueOf(entry) === owner?.value);
    const chosen = branchOf(expression) ?? (equal.length === 1 ? equal[0] : undefined);
    return `<h4>Les voies possibles</h4><ul class="pmc-lanes">${[[`Si ${say(expression.condition)}`, expression.then] as const, ['Sinon', expression.otherwise] as const].map(([title, entry]) => laneOf(entry === chosen ? chosenKind : 'Autre voie', title, entry === chosen, entry)).join('')}</ul>${nested(referencesOf(expression.condition))}`;
  };
  const body = (step: Step) => {
    const expression = expressionOf(step);
    const inputs = [...new Set([...(expression ? referencesOf(expression) : []), ...parentsOf(step)])];
    const conditions = new Set(exceptionsOf(step).flatMap((entry) => entry.condition ? referencesOf(entry.condition) : []));
    const forked = expression && (expression.kind === 'match' || expression.kind === 'any' || expression.kind === 'if' && tone(step) !== 'neutral') ? fork(expression, step) : '';
    const written = new Set(forked ? referencesOf(expression!) : []);
    const law = step.kind === 'rule' ? step.sources.filter(legal) : [];
    const calculated = truth(step) === '' && !exceptionsOf(step).some((entry) => entry.met === 'ok') ? '' : calculation(step);
    const rule = `${calculated ? `<p class="pmc-calculation">${escape(calculated)}</p>` : ''}${documents(law, 'law')}${step.notes.justification ? `<p class="pmc-muted">${escape(step.notes.justification)}</p>` : ''}${step.notes.recherche ? `<p class="pmc-warn">À rechercher : ${escape(step.notes.recherche)}</p>` : ''}`;
    return `${rule && step.kind === 'rule' ? `<h4>La règle</h4>${rule}` : rule}${documents(step.sources.filter((source) => source.kind === 'piece'), 'evidence')}${forked}${nested(inputs.filter((entry) => entry !== step && !written.has(entry) && !conditions.has(entry)))}${exceptionBlocks(step)}`;
  };
  const why = (step: Step, state: Truth) => {
    const expression = expressionOf(step);
    const applied = exceptionsOf(step).find((entry) => entry.met === 'ok');
    if (applied) return `${words.exception} : ${applied.origin.title || applied.when}`;
    const chosen = expression?.kind === 'match' ? caseOf(expression) : undefined;
    if (chosen) return `Voie retenue : ${human(chosen.name)}`;
    const causes = upstream(live(step)).filter((entry) => entry !== step && truth(entry) === state && !live(entry).some((parent) => truth(parent) === state));
    if (state === 'warn' && causes.length) return `À établir : ${causes.slice(0, 3).map((entry) => entry.title).join(', ')}${causes.length > 3 ? '…' : ''}`;
    if (state === 'ko' && causes.length) return `En cause : ${causes.slice(0, 3).map((entry) => entry.title).join(', ')}`;
    return state ? '' : calculation(step);
  };
  const attributes = (step: Step, state: Truth, alias: string[] = []) => `data-node="${step.id}" data-card="${step.id}"${alias.length ? ` data-summary-of="${alias.join(' ')}"` : ''} data-kind="${step === goal ? 'answer' : step.kind}" data-state="${state}"`;
  const node = (step: Step, negated = false): string => {
    if (rendered.has(step.id)) return `<p class="pmc-again">${link(step)} <span class="pmc-muted">déjà exposé</span></p>`;
    rendered.add(step.id);
    const state = negated && boolean(step) ? FLIPPED[truth(step)] : truth(step);
    const head = `<h3>${escape(step.title)}</h3><p class="pmc-result">${answer(step, state)}${badge(step)}</p>`;
    if (step.kind === 'fact') return `<article class="pmc-fact" ${attributes(step, open(step) ? 'warn' : '')}>${head}${body(step)}</article>`;
    const reason = why(step, state);
    return `<details class="pmc-inner" ${attributes(step, state)}${state === 'warn' ? ' open' : ''}><summary>${head}${reason ? `<p class="pmc-why">${escape(reason)}</p>` : ''}</summary><div class="pmc-step-body">${body(step)}</div></details>`;
  };

  const station = (expression: Expression, exit: string, negated = false, alias: string[] = []): Station[] => {
    if (expression.kind === 'not') return station(expression.member, exit, !negated, alias);
    if (expression.kind === 'all' && !negated) return expression.members.flatMap((member, index) => station(member, exit, false, index ? [] : alias));
    if (expression.kind === 'if' && constant(expression.otherwise) !== null) return [...station(expression.condition, resultLabel(valueOf(expression.otherwise)), negated, alias), ...station(expression.then, exit, negated)];
    if (expression.kind === 'if' && constant(expression.then) !== null) return [...station(expression.condition, resultLabel(valueOf(expression.then)), !negated, alias), ...station(expression.otherwise, exit, negated)];
    if (expression.kind === 'leaf' && !expression.refs.length) return [];
    const step = expression.kind === 'leaf' ? expression.ref : undefined;
    const own = step && expressionOf(step);
    if (step && own?.kind === 'all' && !negated && !exceptionsOf(step).length && step.sources.filter(legal).every((source) => referencesOf(own).some((member) => member.sources.some((entry) => identity(entry) === identity(source))))
      && own.members.every((member) => member.kind === 'leaf' && member.ref?.kind === 'rule' && member.ref.parents.length)) return station(own, exit, false, [...alias, step.id]);
    const judged = met(expression) || (verdict && tone(goal) === 'ok' ? negated ? 'ko' : 'ok' : '');
    return [{ step, expression, negated, state: negated ? FLIPPED[judged] : judged, title: step?.title ?? say(expression), exit, alias }];
  };
  const goalExceptions = exceptionsOf(goal);
  const goalConditions = new Set(goalExceptions.flatMap((entry) => entry.condition ? referencesOf(entry.condition) : []));
  const plain = (step: Step): Station => ({ step, negated: false, state: truth(step), title: step.title, exit: '', alias: [] });
  const expression = expressionOf(goal);
  const ordered = (): Step[] => {
    const all = new Set<Step>();
    const queue = parentsOf(goal);
    while (queue.length) { const step = queue.shift()!; if (!all.has(step)) { all.add(step); queue.push(...parentsOf(step)); } }
    return [...all].filter((step) => step.kind === 'rule' || step.id && goal.parents.includes(step.id)).filter((step) => !goalConditions.has(step)).sort((a, b) => a.level - b.level || shown.indexOf(a) - shown.indexOf(b));
  };
  const path = verdict && expression ? station(expression, words.no) : verdict ? parentsOf(goal).filter((step) => !goalConditions.has(step)).map(plain) : ordered().map(plain);
  const covered = new Set(path.flatMap((entry) => [...(entry.step ? upstream([entry.step]) : []), ...(entry.step ? [] : entry.expression ? referencesOf(entry.expression) : [])]));
  const listed = new Set(path.flatMap((entry) => entry.alias));
  path.push(...parentsOf(goal).filter((step) => !covered.has(step) && !listed.has(step.id) && !goalConditions.has(step) && !path.some((entry) => entry.step === step)).map(plain));
  const stopped = verdict && truth(goal) !== 'ok' ? path.findIndex((entry) => entry.state === 'ko' && entry.exit) : -1;
  path.forEach((entry) => entry.step && rendered.add(entry.step.id));
  rendered.add(goal.id);
  path.forEach((entry) => entry.alias.forEach((id) => rendered.add(id)));

  const stationMarkup = (entry: Station, index: number) => {
    const { step, state, negated } = entry;
    const out = stopped >= 0 && index > stopped;
    const hit = index === stopped;
    const reason = step ? why(step, state === '' ? '' : truth(step)) : '';
    const answered = step ? answer(step, step.kind === 'fact' ? truth(step) : state) : verdictTag(state, conditionLabel(state));
    const kind = negated ? 'Ne doit pas être remplie' : '';
    const unmet = step ? exceptionsOf(step).filter((exception) => exception.when) : [];
    const exits = [
      ...(entry.exit ? [`<p class="pmc-exit"${hit ? ' data-hit' : ''}><span>${hit ? 'Sortie du parcours' : 'Si non remplie'}</span> <strong>${escape(entry.exit)}</strong></p>`] : []),
      ...unmet.map((exception) => `<p class="pmc-exit" data-exception${exception.met === 'ok' ? ' data-hit' : ''}><span>Sauf</span> <strong>${escape(exception.when)}</strong></p>`),
    ];
    const inside = step ? body(step) : entry.expression ? fork(entry.expression) || nested(referencesOf(entry.expression)) : '';
    const data = step ? attributes(step, state, entry.alias) : `data-state="${state}"${entry.alias.length ? ` data-card="${entry.alias[0]}" data-summary-of="${entry.alias.join(' ')}"` : ''}`;
    return `<li class="pmc-stop" data-step="${index + 1}" data-state="${state}"${out ? ' data-out' : ''}><span class="pmc-dot" aria-hidden="true">${index + 1}</span><details class="pmc-step" ${data}${!out && (state === 'warn' || state === 'ko') ? ' open' : ''}><summary>${kind ? `<span class="pmc-box-kind">${kind}</span>` : ''}<h3>${escape(entry.title)}</h3><p class="pmc-result">${answered}${step ? badge(step) : ''}</p>${out ? '<p class="pmc-why">Le parcours s’arrête avant cette étape.</p>' : reason ? `<p class="pmc-why">${escape(reason)}</p>` : ''}</summary><div class="pmc-step-body">${inside}</div></details>${exits.length ? `<div class="pmc-exits">${exits.join('')}</div>` : ''}</li>`;
  };
  const exceptionStation = (entry: Exception) => {
    const conditions = entry.condition ? referencesOf(entry.condition) : [];
    const label = entry.met === 'ok' ? 'Appliquée' : entry.met === 'ko' ? 'Non retenue' : entry.met === 'warn' ? 'Indéterminée' : '';
    const principle = entry.met === 'ok' ? goal.origins.find((origin) => origin.role === 'definition' && origin.key === entry.origin.overrides) : undefined;
    return `<li class="pmc-stop" data-state="${entry.met === 'warn' ? 'warn' : ''}"><span class="pmc-dot" aria-hidden="true">!</span><details class="pmc-step" data-kind="exception" data-state="${entry.met === 'warn' ? 'warn' : ''}"${entry.met === 'ok' || entry.met === 'warn' ? ' open' : ''}><summary><span class="pmc-box-kind">${words.exception}</span><h3>${escape(entry.origin.title || human(entry.origin.label) || 'Exception sans titre')}</h3><p class="pmc-result">${verdictTag('', label)}</p>${entry.when ? `<p class="pmc-why">Si ${escape(entry.when)}</p>` : ''}</summary><div class="pmc-step-body">${documents(entry.origin.sources.filter(legal), 'law')}${principle ? `<div class="pmc-overridden" data-part="overridden"><span class="pmc-box-kind">${words.overridden}</span>${describe(principle)}${references(principle)}</div>` : ''}${nested(conditions)}</div></details></li>`;
  };
  const start = () => {
    const law = [...new Map([...summarized.flatMap((step) => step.sources), ...goal.sources].map((source) => [identity(source), source])).values()].filter((source) => source.kind !== 'origin');
    const calculated = calculation(goal);
    const inside = `${calculated ? `<p class="pmc-calculation">${escape(calculated)}</p>` : ''}${documents(law.filter(legal), 'law')}${documents(law.filter((source) => source.kind === 'piece'), 'evidence')}${goal.notes.justification ? `<p class="pmc-muted">${escape(goal.notes.justification)}</p>` : ''}${goal.notes.recherche ? `<p class="pmc-warn">À rechercher : ${escape(goal.notes.recherche)}</p>` : ''}`;
    return `<article class="pmc-start" ${attributes(goal, '', summarized.map((step) => step.id))}><span class="pmc-box-kind">${words.root}</span><h3>${escape(model.objective || goal.title)}</h3>${proofOf(goal, model) ? `<p class="pmc-result">${badge(goal)}</p>` : ''}${inside ? `<details><summary>La règle</summary>${inside}</details>` : ''}</article>`;
  };
  const conclusion = () => {
    const state = truth(goal);
    const main = resultLabel(goal.value) || display(goal);
    const reach = upstream(stopped >= 0 ? path[stopped].step ? [path[stopped].step!] : referencesOf(path[stopped].expression!) : live(goal)).filter((step) => step !== goal);
    const all = [goal, ...reach];
    const groups: Array<[Step[], [string, string]]> = [
      [all.filter((step) => step.kind === 'fact' && open(step)), words.facts],
      [reach.filter((step) => step.kind === 'rule' && open(step) && !live(step).some(open)), ['condition indéterminée', 'conditions indéterminées']],
      [all.filter((step) => !open(step) && proofOf(step, model)?.text === 'Pièce à rattacher'), ['preuve manquante', 'preuves manquantes']],
      [all.filter((step) => proofOf(step, model)?.text === words.lawMissing), mode === 'transactional' ? ['clause à rattacher', 'clauses à rattacher'] : ['fondement à préciser', 'fondements à préciser']],
      [all.filter((step) => proofOf(step, model)?.state === 'ko'), ['citation introuvable', 'citations introuvables']],
    ];
    const reserves = groups.filter(([entries]) => entries.length).map(([entries, noun]) => `<li>${plural(entries.length, noun)} : ${entries.map(link).join(', ')}</li>`);
    const cause = stopped >= 0 ? `<p>Étape décisive : <button type="button" class="pmc-text-action" data-goto="#${stopped + 1}">${stopped + 1}. ${escape(path[stopped].title)}</button></p>` : '';
    const applied = goalExceptions.find((entry) => entry.met === 'ok');
    return `<article class="pmc-outcome" data-outcome="${goal.id}" data-state="${state}"><span class="pmc-box-kind">${words.outcome}</span><h3>${escape(main)}</h3>${cause}${applied ? `<p>${words.exception} appliquée : ${escape(applied.origin.title || applied.when)}</p>` : ''}${reserves.length ? `<p class="pmc-reserve">${words.reserve} :</p><ul class="pmc-reserves">${reserves.join('')}</ul>` : `<p class="pmc-reserve">Contrôle automatique${stopped >= 0 ? ' de l’étape décisive' : ''} : ${words.clear}. Il ne valide ni les faits ni l’analyse juridique.</p>`}</article>`;
  };

  const overview = path.length > 1 ? `<ol class="pmc-overview" aria-label="Vue d’ensemble des étapes">${path.map((entry, index) => `<li data-state="${entry.state}"${stopped >= 0 && index > stopped ? ' data-out' : ''}><button type="button" data-goto="#${index + 1}" title="${escape(entry.title)}" aria-label="Étape ${index + 1} : ${escape(entry.title)}${conditionLabel(entry.state) ? `, ${conditionLabel(entry.state).toLowerCase()}` : ''}"><span class="pmc-dot">${MARKS[entry.state]}</span><span class="pmc-overview-label">${escape(entry.title)}</span></button></li>`).join('')}<li data-state="${truth(goal)}"><button type="button" data-goto="#end" title="${words.outcome}"><span class="pmc-dot">${MARKS[truth(goal)]}</span><span class="pmc-overview-label">${words.outcome}</span></button></li></ol>` : '';
  const main = `${start()}${overview}<ol class="pmc-line">${path.map(stationMarkup).join('')}${goalExceptions.map(exceptionStation).join('')}<li class="pmc-stop" data-step="end" data-state="${truth(goal)}"><span class="pmc-dot" aria-hidden="true">${MARKS[truth(goal)]}</span>${conclusion()}</li></ol>`;
  summarized.forEach((step) => rendered.add(step.id));
  const rest = [...roots, ...candidates].map((step) => rendered.has(step.id) ? '' : node(step)).join('');
  const unused = model.others.length ? `<details class="pmc-unused"><summary>${model.others.length} document${model.others.length > 1 ? 's' : ''} cité${model.others.length > 1 ? 's' : ''} à rattacher</summary>${documents(model.others, 'other')}</details>` : '';
  return `<div class="pmc-path">${main}</div>${unused}${rest ? `<section class="pmc-path pmc-others-map"><h4>${words.others}</h4><p class="pmc-muted">${words.othersNote}</p>${rest}</section>` : ''}`;
}
