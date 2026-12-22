const decode = (value) => value.replace(/\\\r?\n[ \t]*/g, '').replace(/\\([\s\S])/g, (_, char) => char === 'n' ? '\n' : char === 't' ? '\t' : char);

const ANCHOR = /\|\s*(?:LEGIARTI|JORFARTI|JURITEXT|CETATEXT|CONSTEXT)\d+/;
const CITED = /\b(?:LEGIARTI|JORFARTI|JURITEXT|CETATEXT|CONSTEXT)\d{12}\b/g;
const MALFORMED = /\b(?:LEGIARTI|JORFARTI|JURITEXT|CETATEXT|CONSTEXT)(?!\d{12}\b)[\w-]*/;
const WHOLE_TEXT = /\b(?:LEGITEXT|JORFTEXT)\d+/;
const ARTICLE_LABEL = /\d[\p{L}\p{N}]*_\p{L}[\p{L}_]*$/u;
const ESTABLISHED = /^\S+\s+\S+\s+(?:rempli\b|(?:égal à|equals)\s+(?:-?\d|\||vrai\b|faux\b|true\b|false\b|(?:[\p{L}\p{N}_]+\.)*(?:Confirmé|Réfuté)(?![\p{L}\p{N}_])))/u;
const PIECE = /^\[([^\]\n]+)\]\(([^)\s]+)\)\s*«\s*(.*?)\s*»$/u;
const PIECE_LINE = /^\s*(?:#{1,6}\s+|[-*]\s+)?(\[[^\]\n]+\]\((?!https?:)[^)\s]+\)\s*«.*»)\s*$/u;
const DECLARED_TEST = /#\[test\]\s*(?:déclaration|declaration)\s+(?:champ d'application|scope)\s+([\p{L}\p{N}_]+)/gu;

const CONTRACT_WORDS = /(?<![\p{L}])(?:contrat|convention|clause|statuts|pacte|avenant|bail|protocole|conditions générales|CGV|accord)(?![\p{L}])/iu;
const CLAUSE_TITLE = /^(?:article|art\.|clause|annexe|préambule|stipulation)(?![\p{L}])/iu;

// Une clause de contrat est une source : son titre ## nomme la clause, son texte exact suit entre « ».
// Hors mode contrat, le titre doit nommer l'acte (contrat, statuts, bail…) pour éviter de prendre un article de loi sans identifiant pour une clause.
export function clauseHeading(title, next, contract = false) {
  const text = String(title ?? '').trim();
  if (!text || ANCHOR.test(text) || WHOLE_TEXT.test(text) || !String(next ?? '').trim().startsWith('«')) return false;
  return CONTRACT_WORDS.test(text) || contract && CLAUSE_TITLE.test(text);
}

export function catalaDocumentation(content, { test = false, contract = false, language = 'fr' } = {}) {
  const entries = [];
  const errors = [];
  const issue = (line, fr, en) => errors.push({ line, message: language === 'en' ? en : fr });
  const tests = new Set([...content.matchAll(DECLARED_TEST)].map((match) => match[1]));
  const lines = content.split(/\r?\n/);
  let headings = [];
  let fence = '';
  let code = false;
  let startLine = 0;
  let block = [];
  let scope = '';
  const cited = new Set();
  const uncited = [];
  const orphanPieces = (pieces) => {
    if (!contract) for (const line of pieces) issue(line,
      'pièce sans fait juste dessous : placez cette ligne ## [Pièce](chemin) « extrait » juste au-dessus de la ligne règle calcul.fait rempli ou définition calcul.fait égal à … qu’elle établit.',
      'This document quote has no fact directly below it. Put the line ## [Pièce](path) « exact quote » directly above the règle calcul.fait rempli or définition calcul.fait égal à … line it supports.');
  };
  const inspect = () => {
    const text = block.join('\n');
    const anchored = Boolean(headings.at(-1)?.anchored);
    const tokens = /#\[\s*doc\s*=\s*"((?:\\[\s\S]|[^"\\])*)"\s*\]|##[ \t]+([^\n]*)|#\[(?:"(?:\\[\s\S]|[^"\\])*"|[^\]])*\]|"(?:\\[\s\S]|[^"\\])*"|#[^\n]*|(?<![\p{L}\p{N}_])(?:(?:déclaration|declaration)\s+(?:champ d'application|scope|structure|énumération|enumeration)|définition|definition|règle|rule|déclaration|declaration|champ d'application|scope|assertion|entrée|input|résultat|output|interne|internal|contexte|context|étiquette|label|exception)(?![\p{L}\p{N}_])/gu;
    let pending = [];
    let meta = {};
    let pendingLine = 0;
    let pieces = [];
    let previous;
    let counted = 0;
    let newlines = 0;
    const lineAt = (offset) => {
      if (offset < counted) { counted = 0; newlines = 0; }
      for (; counted < offset; counted++) if (text.charCodeAt(counted) === 10) newlines++;
      return startLine + newlines + 1;
    };
    for (const token of text.matchAll(tokens)) {
      if (token[1] !== undefined || token[2] !== undefined) {
        if (previous) previous.endLine = lineAt(token.index) - 1;
        previous = undefined;
        pendingLine ||= lineAt(token.index);
        if (token[1] !== undefined) {
          pending.push(decode(token[1]));
          const field = decode(token[1]).match(/^\s*(titre|source|quote)\s*:/im)?.[1];
          if (field) issue(lineAt(token.index),
            `#[doc] contient « ${field}: » : le titre va dans ## texte court, la source juridique dans le titre de section.`,
            `#[doc] contains "${field}:". Put the title after ## and the legal source in the section heading.`);
        } else if (PIECE.test(token[2].trim())) {
          const [, label, target, quote] = PIECE.exec(token[2].trim());
          pending.push(`[${label}](${target})\n« ${quote} »`);
          meta.piece = true;
          pieces.push(lineAt(token.index));
        } else {
          meta.title = token[2].trim();
          const words = meta.title.split(/\s+/).filter(Boolean);
          if (words.length < 2 || words.length > 7 || /[_?]/.test(meta.title)) {
            if (meta.title.includes('/') || /\.md$/i.test(meta.title)) issue(lineAt(token.index),
              `La ligne « ${meta.title} » est interprétée comme un titre. Pour citer une pièce, écrivez ## [Document](chemin) « extrait exact ». Pour un titre, utilisez 2 à 7 mots.`,
              `Heading "${meta.title}" is read as a title. To cite a document, write ## [Document](path) « exact quote ». For a title, use 2 to 7 words.`);
            else issue(lineAt(token.index),
              `titre « ${meta.title} » : écrivez 2 à 7 mots, sans identifiant de variable ni « ? ».`,
              `Invalid title "${meta.title}". Use 2 to 7 words. Remove variable names, underscores and question marks.`);
          }
        }
        continue;
      }
      if (/^(?:étiquette|label|exception)$/.test(token[0])) {
        const label = text.slice(token.index + token[0].length).match(/^\s+([\p{L}\p{N}_]+)/u)?.[1] ?? '';
        if (/article/i.test(label) && /\d/.test(label) && !ARTICLE_LABEL.test(label)) issue(lineAt(token.index),
          `étiquette « ${label} » : ajoutez le texte après le numéro (ex. article_2_code_civil).`,
          `Label "${label}" lacks the source name. Add it after the article number, as in article_2_code_civil.`);
        continue;
      }
      if (/^[#"]/.test(token[0])) continue;
      if (/^(?:champ d'application|scope)$/.test(token[0])) scope = text.slice(token.index + token[0].length).match(/^\s+([\p{L}\p{N}_]+)/u)?.[1] ?? '';
      if (/^(?:déclaration|declaration)/.test(token[0])) scope = '';
      if (previous) previous.endLine = lineAt(token.index) - 1;
      const line = lineAt(token.index);
      const doc = pending.join('\n');
      const title = meta.title ?? (meta.piece ? '' : doc.trim());
      const entry = { startLine: pendingLine || line, endLine: startLine + block.length, doc, hasDoc: pending.length > 0, title };
      entries.push(entry);
      previous = entry;
      if (/^(?:entrée|input)$/.test(token[0]) && !meta.title) issue(line,
        'titre manquant pour cette entrée. Écrivez ## texte court au-dessus.',
        'This input has no title. Add ## followed by a short title above the input.');
      if (/^(?:définition|definition|règle|rule)$/.test(token[0]) && !contract && tests.has(scope)) {
        if (meta.piece) cited.add(scope);
        else if (ESTABLISHED.test(text.slice(token.index).split('\n')[0])) uncited.push({ scope, line });
      }
      if (/^(?:définition|definition|règle|rule)$/.test(token[0]) && !test && !tests.has(scope) && !anchored) issue(line,
        contract ? "règle sans clause ni texte : placez-la sous le titre de sa clause (## Article N — Intitulé), suivi du texte exact de la clause entre « », ou sous un titre ## Article N | LEGIARTI… suivi de l'extrait." : "règle sans source juridique : placez-la sous un titre ## Article N | LEGIARTI… (JORFARTI) ou ## Décision | JURITEXT… (CETATEXT, CONSTEXT), suivi de l'extrait exact entre « ».",
        contract ? 'This rule has no clause or legal source. Put it below ## Article N — Intitulé or ## Article N | LEGIARTI… and the exact quote in « ».' : 'This rule has no legal source. Add ## Article N | LEGIARTI… or ## Décision | JURITEXT… above the rule. Put the exact quote in « » below the heading.');
      if (!/^(?:définition|definition|règle|rule)$/.test(token[0])) orphanPieces(pieces);
      pieces = [];
      pending = [];
      meta = {};
      pendingLine = 0;
    }
    orphanPieces(pieces);
    block = [];
  };
  const anchoredIds = new Set();
  let own = [];
  lines.forEach((line, index) => {
    if (!/^#{1,6}\s/.test(line) || !ANCHOR.test(line) || !(lines.slice(index + 1).find((following) => following.trim()) ?? '').trim().startsWith('«')) return;
    for (const id of line.match(CITED) ?? []) anchoredIds.add(id);
  });
  lines.forEach((line, index) => {
    const malformed = line.match(MALFORMED);
    if (malformed) issue(index + 1,
      'identifiant Légifrance mal formé : le préfixe est suivi de 12 chiffres, sans espace.',
      `Invalid Légifrance ID "${malformed[0]}". Put 12 digits directly after the prefix.`);
    if (/^#{1,6}\s/.test(line) && WHOLE_TEXT.test(line)) issue(index + 1,
      "citez l'article (LEGIARTI ou JORFARTI), pas le texte entier (LEGITEXT ou JORFTEXT).",
      `"${line.match(WHOLE_TEXT)[0]}" identifies a complete text. Cite the article with a LEGIARTI or JORFARTI ID.`);
    const inclusion = line.match(/^>\s*(?:Inclusion|Include)\s*:\s*(\S+)/)?.[1];
    if (inclusion && !/^(?:LEGIARTI|JORFARTI)\d+$/.test(inclusion) && (inclusion.startsWith('/') || inclusion.split(/[\\/]/).includes('..'))) issue(index + 1,
      `inclusion « ${inclusion} » hors du dossier du programme : placez le fichier dans le programme.`,
      `The included file "${inclusion}" is outside the program folder. Move it into the folder and use a relative path.`);
    if (!code && !contract && PIECE_LINE.test(line)) issue(index + 1,
      `pièce hors du bloc catala, donc rattachée à aucun fait : déplacez cette ligne dans le bloc \`\`\`catala du test, juste au-dessus du fait qu’elle établit, sous la forme ## ${line.match(PIECE_LINE)[1]}`,
      `This document quote is outside the catala block and supports no fact. Move it into the \`\`\`catala block of the test, directly above the fact it supports, as ## ${line.match(PIECE_LINE)[1]}`);
    const heading = !fence && line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const next = lines.slice(index + 1).find((following) => following.trim()) ?? '';
      headings = [...headings.filter((entry) => entry.level < heading[1].length), { level: heading[1].length, anchored: ANCHOR.test(heading[2]) && next.trim().startsWith('«') || clauseHeading(heading[2], next, contract) }];
      own = heading[2].match(CITED) ?? [];
      if (own.length > 1) issue(index + 1,
        'une section = une source : ce titre cite plusieurs identifiants. Écrivez une section ## Article N | LEGIARTI… par source, avec son extrait et sa règle.',
        `This heading cites several IDs: ${own.join(', ')}. Create a separate section for each source with its quote and rule.`);
    }
    for (const id of line.match(CITED) ?? []) {
      if (!anchoredIds.has(id)) issue(index + 1,
        `${id} cité sans section propre : écrivez ## Article N | ${id} suivi de l'extrait entre « ».`,
        `"${id}" has no source section. Add ## Article N | ${id} followed by the exact quote in « ».`);
      else if (!own.includes(id) && !inclusion) issue(index + 1,
        `${id} cité hors de sa section : une règle = une source. Ne citez ${id} que dans son titre ## Article N | ${id}, jamais dans le texte d'une autre section.`,
        `"${id}" occurs outside its section. Cite it only in its own heading, ## Article N | ${id}.`);
    }
    const marker = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (marker && fence && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
      if (code) inspect();
      fence = ''; code = false;
    } else if (marker && !fence) {
      if (/catala/i.test(marker[2]) && !/^catala(?:-metadata)?\s*$/.test(marker[2])) issue(index + 1,
        'bloc ignoré par Catala : ouvrez-le exactement par ```catala ou ```catala-metadata, sans espace ni majuscule.',
        'Catala ignores this block. Start it with exactly ```catala or ```catala-metadata.');
      fence = marker[1]; code = /^catala(?:-metadata)?\s*$/.test(marker[2].trim()); startLine = index + 1;
    } else if (fence && code) block.push(line);
  });
  if (code) inspect();
  for (const { scope: name, line } of uncited) if (cited.has(name)) issue(line,
    'fait sans pièce : écrivez juste au-dessus une ligne ## [Pièce](chemin de la pièce) « extrait exact » par pièce qui l’établit. Un fait que les pièces ne tranchent pas s’écrit définition cas.fait égal à Inconnu (type Appréciation, format.md) ; règle cas.fait non rempli vaut pour un fait absent.',
    'This fact has no supporting document. Add ## [Pièce](path) « exact quote » above it for each document. For a fact the documents do not settle, use définition cas.fait égal à Inconnu (type Appréciation, format.md). Use règle cas.fait non rempli only for an absent fact.');
  return { entries, errors };
}

export function testsWithoutAssertion(content) {
  const asserted = new Set();
  for (const match of content.matchAll(/^\s*(?:champ d'application|scope)\s+([\p{L}\p{N}_]+)\s*:([\s\S]*?)(?=^\s*(?:#\[test\]|déclaration|declaration|champ d'application|scope)(?![\p{L}\p{N}_])|^\s*```|(?![\s\S]))/gmu)) {
    if (/(?<![\p{L}\p{N}_])assertion(?![\p{L}\p{N}_])/u.test(match[2])) asserted.add(match[1]);
  }
  return [...content.matchAll(/#\[test\]\s*(?:déclaration|declaration)\s+(?:champ d'application|scope)\s+([\p{L}\p{N}_]+)/gu)]
    .filter((match) => !asserted.has(match[1]))
    .map((match) => ({ scope: match[1], line: content.slice(0, match.index).split('\n').length }));
}
