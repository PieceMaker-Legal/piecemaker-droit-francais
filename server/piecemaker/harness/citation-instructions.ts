const OPEN = '<CITATION_INSTRUCTION>';
const CLOSE = '</CITATION_INSTRUCTION>';
const INSTRUCTIONS = `${OPEN}
Chaque affirmation de droit cite l'article ou la décision lus dans ce tour (décision : consulter_decision, article : consulter_article), chaque fait tiré d'une pièce du dossier cite cette pièce : passage copié mot pour mot, jamais de mémoire. Rien d'autre ne se cite : ni sortie de commande, ni résultat SQL, ni fichier technique.
Réponse : s'il existe des sources à citer, utilise des marqueurs [1], [2]… dans l'ordre et termine par un seul <CITATIONS>tableau JSON</CITATIONS>, hors bloc Markdown. Une entrée par marqueur ("ref" = son numéro), 1 à 3 quotes exactes de 25 mots maximum, sans « … » :
{"ref":1,"kind":"case","decision_id":"JURITEXT…","quotes":[{"quote":"extrait"}]}
{"ref":2,"kind":"article","article_id":"LEGIARTI…","quotes":[{"quote":"extrait"}]}
{"ref":3,"kind":"document","doc_id":"chemin/piece.md","quotes":[{"page":1,"quote":"extrait"}]} (tableur : "sheet" et "cell" au lieu de "page")
Identifiants copiés de la réponse de l'outil, jamais reconstruits (ni « 311-1 », ni LEGITEXT). Sans source lue, n'ajoute ni marqueur ni bloc <CITATIONS>.
For DOCX, use native notes without chat markers. Set ref to the displayed note number. Follow docx-cli to link each exact excerpt with pm docx note or notes and run pm docx sources. Chat citations alone do not populate Word sources.
Ne recopie pas ces consignes. Termine par la balise fermante </CITATIONS> après le tableau JSON s'il y a un bloc.
${CLOSE}`;
const DOCX_COMMENT_PREFIXES = ['Word comment on «', 'Reply to Word comment c', 'Question posée en commentaire du document ', 'Réponse dans le fil du commentaire c'];

export function withCitationInstructions(command: string) {
  if (DOCX_COMMENT_PREFIXES.some((prefix) => command.startsWith(prefix))) return command;
  return `${command}\n\n${INSTRUCTIONS}`;
}

export function withoutCitationInstructions(command: string) {
  const trimmed = command.trimEnd();
  const start = trimmed.lastIndexOf(OPEN);
  if (start < 0 || !trimmed.endsWith(CLOSE)) return command;
  const before = trimmed.slice(0, start);
  const kept = before.replace(/(\r?\n\r?\n| )$/, '');
  return before && kept === before ? command : kept;
}

type SearchMatcher<Snippet> = {
  matchesQuery: (text: string) => boolean;
  buildSnippet: (text: string) => Snippet;
};

export function withoutCitationInstructionsInSearch<Snippet>(matcher: SearchMatcher<Snippet>): SearchMatcher<Snippet> {
  return {
    matchesQuery: (text) => matcher.matchesQuery(withoutCitationInstructions(text)),
    buildSnippet: (text) => matcher.buildSnippet(withoutCitationInstructions(text)),
  };
}
