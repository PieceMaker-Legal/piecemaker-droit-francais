export function renameError(message: string, alternatives?: string[]): string {
  if (message.startsWith('Le nom doit commencer par une date')) return 'Use a label in the form YYYY-MM-DD_Title.';
  if (message.startsWith('Le nom ne peut contenir')) return 'Do not use / \\ : * ? " < > | or control characters in the label.';
  if (message === 'Plusieurs pièces correspondent à ce chemin.') return 'More than one document has this path.';
  if (alternatives && message.startsWith('Pièce introuvable dans le dossier : ')) {
    const file = message.slice('Pièce introuvable dans le dossier : '.length);
    const paths = alternatives.length ? `\nFiles with the same name:\n${alternatives.join('\n')}` : '';
    return `File not found: ${file}. Use a path relative to the case folder.${paths}`;
  }
  return message
    .replace(/^Dossier de rangement invalide : (.*)$/s, 'Invalid destination folder: "$1". Folder names must not start with a dot or contain : * ? " < > | or control characters.')
    .replace(/^Une pièce ne se range pas dans « (.*) »\.$/s, 'Do not file documents in this technical folder: $1')
    .replace(/^Ce fichier relève d’un dossier technique de PieceMaker et n’entre pas dans l’arborescence : /, 'Cannot move a file from a technical folder: ')
    .replace(/^Le nom dépasse (\d+) caractères\.$/, 'Use at most $1 characters in the label.')
    .replace(/^Une autre pièce du dossier porte déjà ce nom : /, 'Another document in this case has this name: ')
    .replace(/^Un fichier existe déjà à cet emplacement : /, 'A file already exists at this path: ')
    .replace(/^Pièce introuvable dans le dossier : (.*)$/s, "File not found at the recorded path: $1. Find it in the case folder. Set data_json = json_set(data_json, '$.path', '<new path>').");
}
