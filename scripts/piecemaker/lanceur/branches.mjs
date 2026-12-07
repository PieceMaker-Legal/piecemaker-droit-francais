export const REFS_FORMAT = '%(refname)%09%(objectname:short)%09%(committerdate:unix)%09%(subject)';

export function parseWorktrees(porcelain) {
  const byBranch = new Map();
  for (const block of String(porcelain).split(/\n\s*\n/)) {
    const lines = block.split('\n');
    const directory = lines.find((line) => line.startsWith('worktree '))?.slice(9);
    const branch = lines.find((line) => line.startsWith('branch refs/heads/'))?.slice(18);
    if (!directory || !branch || lines.some((line) => line.startsWith('prunable'))) continue;
    byBranch.set(branch, directory);
  }
  return byBranch;
}

export function assembleBranches(refsOutput, worktrees, { mainBranch = 'main', limit = 40 } = {}) {
  const byName = new Map();
  for (const line of String(refsOutput).split('\n')) {
    const [ref, sha, date, ...subject] = line.split('\t');
    if (!ref || !sha) continue;
    const local = ref.startsWith('refs/heads/');
    const name = local ? ref.slice(11) : ref.replace(/^refs\/remotes\/origin\//, '');
    if (name === ref || name === 'HEAD') continue;
    const entry = byName.get(name) ?? { nom: name, date: 0, sujet: '', local: null, distante: null };
    if (local) entry.local = sha;
    else entry.distante = sha;
    if (Number(date) > entry.date) {
      entry.date = Number(date);
      entry.sujet = subject.join('\t');
    }
    byName.set(name, entry);
  }
  const list = [...byName.values()]
    .map((entry) => ({ ...entry, dossier: worktrees.get(entry.nom) ?? null }))
    .sort((a, b) => (b.nom === mainBranch) - (a.nom === mainBranch) || b.date - a.date);
  return limit ? list.slice(0, limit) : list;
}
