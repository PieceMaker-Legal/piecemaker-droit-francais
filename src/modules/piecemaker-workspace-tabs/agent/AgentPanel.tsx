import { ArrowLeft, File, Filter, Folder, FolderSync, NotebookPen, Plus, Search, Settings as SettingsIcon } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { ModelSelect } from '@/modules/piecemaker-quota';
import { groupSessionsByState, SessionStateGroups } from '@/modules/piecemaker-session-groups';
import type { SessionActivityState } from '@/modules/piecemaker-session-groups';
import { ACTIVE_THREAD_STATES, agentApi } from '@/modules/piecemaker-workspace-tabs/agent/agentApi';
import type { AgentDreamSettings, AgentProvider, AgentSettings, AgentState, AgentThread, AgentThreadState } from '@/modules/piecemaker-workspace-tabs/agent/agentApi';
import { AgentCards, pendingCards } from '@/modules/piecemaker-workspace-tabs/agent/AgentCards';
import { AgentScheduled } from '@/modules/piecemaker-workspace-tabs/agent/AgentScheduled';
import { CaseFolders, CaseGoals } from '@/modules/piecemaker-workspace-tabs/agent/CaseFolders';
import { Library } from '@/modules/piecemaker-workspace-tabs/agent/Library';
import { Section } from '@/modules/piecemaker-workspace-tabs/agent/AgentSection';
import { age, bytes, DELIVERABLE_LABELS, PROVIDER_LABELS, THREAD_STATE_COLORS, THREAD_STATE_LABELS } from '@/modules/piecemaker-workspace-tabs/agent/agentFormat';
import { ProjectArtifactCards, ProjectArtifactDialog, ProjectCustomView } from '@/modules/piecemaker-artifacts';
import { useSubagent } from '@/modules/piecemaker-workspace-tabs/agent/subagent';
import { useAgentState } from '@/modules/piecemaker-workspace-tabs/agent/useAgentState';
import type { AgentActions } from '@/modules/piecemaker-workspace-tabs/agent/useAgentState';

const ThreadConversation = lazy(() => import('@/modules/piecemaker-workspace-tabs/agent/ThreadConversation'));
const threadLoading = <p role="status" className="p-4 text-sm">Chargement de la session…</p>;

type AgentPanelTab = 'threads' | 'context' | 'settings' | 'scheduled' | 'library' | 'custom';
type SettingsTab = 'general' | 'instructions' | 'dream' | 'brain' | 'folders';
const SETTINGS_TABS: Array<[SettingsTab, string]> = [['general', 'Général'], ['instructions', 'Instructions'], ['dream', 'Dream'], ['brain', 'Brain'], ['folders', 'Dossiers actifs']];

const TABS: Array<[AgentPanelTab, string, string]> = [['threads', 'Fils', 'Fils de discussion'], ['context', 'Contexte', 'Contexte'], ['scheduled', 'Planifiées', 'Tâches planifiées'], ['custom', 'Vue personnalisée', 'Vue personnalisée']];
/** La Library (Legal-OKF, clients et projets des dossiers) n'existe qu'au niveau de l'agent central. */
const CENTRAL_TABS: Array<[AgentPanelTab, string, string]> = [...TABS, ['library', 'Library', 'Library : templates, guidelines, projets et clients']];
const PROVIDERS: AgentProvider[] = ['claude', 'codex', 'mistral'];
const inputClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-ring';
const buttonClass = 'rounded-lg bg-muted px-3 py-1.5 text-sm text-foreground hover:bg-accent disabled:opacity-40';

function Row({ icon, title, detail, trailing, onClick }: { icon: ReactNode; title: string; detail?: string; trailing?: ReactNode; onClick?: () => void }) {
  const content = <>
    <span className="shrink-0 text-muted-foreground">{icon}</span>
    <span className="min-w-0 flex-1 truncate text-sm text-foreground">{title}{detail && <span className="ml-2 text-xs text-muted-foreground">{detail}</span>}</span>
    {trailing && <span className="shrink-0 text-xs text-muted-foreground">{trailing}</span>}
  </>;
  return onClick
    ? <button type="button" className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-accent" onClick={onClick}>{content}</button>
    : <div className="flex items-center gap-3 px-2 py-2">{content}</div>;
}

const folderName = (folder: string) => folder.split(/[\\/]/).filter(Boolean).at(-1) ?? folder;
const THREAD_ACTIVITY: Record<AgentThreadState, SessionActivityState> = {
  blocked: 'attention', review_ready: 'attention', queued: 'running', working: 'running', stopped: 'idle', done: 'done', failed: 'failed',
};
function Threads({ state, act, query, filter, onOpen }: { state: AgentState; act: AgentActions; query: string; filter: AgentThreadState | 'all'; onOpen: (threadId: string) => void }) {
  const pending = pendingCards(state).count;
  const hasCriteria = Boolean(query) || filter !== 'all';
  const threads = state.threads
    .filter((thread) => filter === 'all'
      ? !(thread.resolved && state.deliverables.filter(deliverable => deliverable.threadId === thread.id).every(deliverable => deliverable.state === 'valide'))
      : thread.state === filter)
    .filter((thread) => !query || thread.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const groups = state.central
    ? [...new Set([...threads, ...state.threads].map((thread) => thread.projectPath))].map((folder) => ({ folder, threads: threads.filter((thread) => thread.projectPath === folder) }))
    : [{ folder: null, threads }];
  return <>
    {pending > 0 && <div className="px-3 pt-3"><Section title="À traiter" count={pending}><AgentCards state={state} act={act} /></Section></div>}
    {!threads.length && <p className="px-4 py-8 text-center text-sm text-muted-foreground">{state.threads.length ? 'Aucun fil ne correspond.' : 'Aucun fil pour l’instant. Les tâches confiées par l’agent apparaîtront ici.'}</p>}
    {groups.map((group) => <section key={group.folder ?? 'fils'} hidden={!group.threads.length} aria-label={group.folder ? `Dossier ${folderName(group.folder)}` : undefined}>
        {group.folder && <h3 className="flex items-center gap-2 px-4 pt-3 text-sm font-medium text-muted-foreground"><Folder className="h-3.5 w-3.5" />{folderName(group.folder)}</h3>}
        <SessionStateGroups className="px-2 py-2" rowsClassName="space-y-1" forceExpanded={hasCriteria} groups={groupSessionsByState(group.threads, (thread) => THREAD_ACTIVITY[thread.state])}
          rowKey={(thread) => thread.id} renderRow={(thread) => <ThreadRow thread={thread} state={state} act={act} onOpen={onOpen} />} />
      </section>)}
  </>;
}

function ThreadRow({ thread, state, act, onOpen }: { thread: AgentThread; state: AgentState; act: AgentActions; onOpen?: (threadId: string) => void }) {
  const navigate = useNavigate();
  const subagent = useSubagent();
  const deliverables = state.deliverables.filter((deliverable) => deliverable.threadId === thread.id);
  const active = ACTIVE_THREAD_STATES.includes(thread.state);
  const needsValidation = !thread.resolved || deliverables.some(deliverable => deliverable.state !== 'valide');
  return <div className="group rounded-xl px-2 py-2 hover:bg-accent" data-thread={thread.id}>
    <button type="button" className="flex w-full items-center gap-3 text-left" disabled={!thread.sessionId} onClick={() => thread.sessionId && !subagent?.open(thread) && (onOpen ? onOpen(thread.id) : navigate(`/session/${thread.sessionId}`))}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${THREAD_STATE_COLORS[thread.state]}`} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] text-foreground">{thread.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{THREAD_STATE_LABELS[thread.state]} · {PROVIDER_LABELS[thread.provider]}{thread.replies.at(-1) ? ` · ${thread.replies.at(-1)!.text}` : ''}</span>
      </span>
      <span className="shrink-0 text-sm text-muted-foreground">{age(thread.updatedAt)}</span>
    </button>
    <div className="ml-5 mt-1 flex items-center gap-2">
      {!active
        ? <button type="button" title={needsValidation ? 'Approuve les livrables de ce fil et le retire de la liste. Un nouveau message le rouvre.' : 'Remet le fil et ses livrables à relire.'} className="text-xs text-muted-foreground hover:text-foreground" onClick={() => void act('thread/resolve', { threadId: thread.id, resolved: needsValidation })}>{needsValidation ? 'Valider' : 'Rouvrir'}</button>
        : <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => void act('thread/stop', { threadId: thread.id })}>Arrêter</button>}
    </div>
    {thread.checklist && <pre className="ml-5 mt-1 whitespace-pre-wrap rounded-lg border border-border px-3 py-2 font-sans text-sm text-foreground/80" data-checklist={thread.id}>{thread.checklist.text}</pre>}
    {deliverables.length > 0 && <ul className="ml-5 mt-1 space-y-1">{deliverables.map((deliverable) => <li key={deliverable.id} className="flex items-center gap-2 text-sm text-foreground/80">
      <File className="h-3.5 w-3.5 text-muted-foreground" /><span className="min-w-0 flex-1 truncate">{deliverable.title}</span><span className="text-xs text-muted-foreground">{DELIVERABLE_LABELS[deliverable.state]}</span>
    </li>)}</ul>}
  </div>;
}

function Context({ state, act, projectPath, onTab, onOpenArtifact }: { state: AgentState; act: AgentActions; projectPath: string; onTab: (tab: AgentPanelTab) => void; onOpenArtifact: (url: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const folders = state.central ? state.settings.folders : [projectPath, ...state.settings.folders.filter((folder) => folder !== projectPath)];
  const memoryLines = state.memory.text.trim() ? state.memory.text.trim().split('\n').filter(Boolean).length : 0;
  async function upload(files: FileList | null) {
    for (const file of Array.from(files ?? [])) {
      const content = await new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1] ?? ''); reader.readAsDataURL(file); });
      await act('file', { name: file.name, content });
    }
  }
  return <div className="flex h-full flex-col">
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
      <div className="px-2 pb-2"><select aria-label="Visibilité" className="rounded-lg bg-transparent text-[15px] text-foreground" defaultValue="me"><option value="me">Vous uniquement</option></select></div>
      {state.central ? <CaseFolders state={state} projectPath={projectPath} save={(patch) => void act('settings', patch, 'PUT')} /> : <CaseGoals project={projectPath} />}
      <Section title="Instructions" count={state.settings.instructions.trim() ? 1 : 0}>
        <Row icon={<NotebookPen className="h-4 w-4" />} title="Instructions du projet" detail={state.settings.instructions.trim() || 'Aucune pour l’instant'} onClick={() => onTab('settings')} />
      </Section>
      <Section title="Mémoire" count={memoryLines} initiallyOpen={false}>
        {memoryLines ? <p className="whitespace-pre-wrap px-2 text-sm text-foreground/80">{state.memory.text}</p> : <p className="px-2 text-xs text-muted-foreground">La mémoire du projet est vide.</p>}
      </Section>
      <Section title="Fichiers" count={folders.length + state.files.length} action={<>
        <button type="button" aria-label="Ajouter un fichier" className="rounded-lg p-2 text-foreground/80 hover:bg-accent" onClick={() => fileRef.current?.click()}><Plus className="h-4 w-4" /></button>
        <input ref={fileRef} type="file" multiple hidden onChange={(event) => { void upload(event.target.files); event.target.value = ''; }} />
      </>}>
        {folders.map((folder) => <Row key={folder} icon={<FolderSync className="h-4 w-4" />} title={folderName(folder)} detail="Cet ordinateur" />)}
        {state.files.map((file) => <Row key={file.name} icon={<Folder className="h-4 w-4" />} title={file.name} trailing={age(file.updatedAt)} />)}
      </Section>
      <Section title="Artéfacts" count={state.artifacts.length}>
        {state.artifacts.length ? state.artifacts.map((artifact) => <button key={artifact.url} type="button" onClick={() => onOpenArtifact(artifact.url)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-accent">
          <span className="h-9 w-12 shrink-0 rounded-md border border-border bg-gradient-to-br from-muted to-muted/30" />
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{artifact.title}</span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs text-foreground">V</span>
          <span className="w-10 shrink-0 text-right text-xs text-muted-foreground">{age(artifact.updated_at)}</span>
        </button>) : <p className="px-2 text-xs text-muted-foreground">Aucun artéfact.</p>}
      </Section>
      <Section title="Livrables" count={state.deliverables.length} initiallyOpen={state.deliverables.length > 0}>
        {state.deliverables.length ? state.deliverables.map((deliverable) => <div key={deliverable.id} className="flex items-center gap-3 px-2 py-2">
          <File className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate text-sm text-foreground">{deliverable.title}</span><span className="text-xs text-muted-foreground">{DELIVERABLE_LABELS[deliverable.state]}</span>{deliverable.threadId === null && deliverable.state !== 'valide' && <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => void act('deliverable', { id: deliverable.id, state: 'valide' }, 'PUT')}>Valider</button>}
        </div>) : <p className="px-2 text-xs text-muted-foreground">Aucun livrable.</p>}
      </Section>
    </div>
    <footer className="shrink-0 border-t border-border px-5 py-3">
      <div className="h-1 rounded-full bg-muted"><div className="h-1 rounded-full bg-blue-500" style={{ width: `${Math.max(1, Math.min(100, state.storage.total ? state.storage.used / state.storage.total * 100 : 0))}%` }} /></div>
      <p className="mt-2 text-xs text-muted-foreground">{bytes(state.storage.used)} sur {bytes(state.storage.total)} utilisés</p>
    </footer>
  </div>;
}

function Instructions({ state, act }: { state: AgentState; act: AgentActions }) {
  const [instructions, setInstructions] = useState(state.settings.instructions);
  const [memory, setMemory] = useState(state.memory.text);
  const editingInstructions = useRef(false);
  useEffect(() => {
    if (!editingInstructions.current) setInstructions(state.settings.instructions);
  }, [state.settings.instructions]);
  useEffect(() => setMemory(state.memory.text), [state.memory.revision, state.memory.text]);
  return <div className="space-y-6 overflow-y-auto px-5 py-4">
    <label className="block">
      <span className="text-sm text-foreground">Instructions du projet</span>
      <span className="mt-1 block text-xs text-muted-foreground">Les nouvelles consignes prennent effet dans les nouvelles sessions, au premier tour après recyclage et dans les nouveaux fils.</span>
      <textarea rows={10} value={instructions} onFocus={() => { editingInstructions.current = true; }} onBlur={() => { editingInstructions.current = false; }} onChange={(event) => setInstructions(event.target.value)} className={`${inputClass} mt-2`} placeholder="Aucune pour l’instant" />
    </label>
    <button type="button" className={buttonClass} disabled={instructions === state.settings.instructions} onClick={() => void act('settings', { instructions }, 'PUT')}>Enregistrer les instructions</button>
    <label className="block">
      <span className="text-sm text-foreground">Mémoire du projet</span>
      <span className="mt-1 block text-xs text-muted-foreground">Ce que l’agent garde d’une conversation à l’autre. Révision {state.memory.revision}.</span>
      {state.memorySubjects.total > 0 && <span className="mt-1 block text-xs text-muted-foreground">{state.memorySubjects.total} autre(s) sujet(s) de mémoire gardé(s) : cet enregistrement ne touche que la mémoire générale.</span>}
      <textarea rows={10} value={memory} onChange={(event) => setMemory(event.target.value)} className={`${inputClass} mt-2`} />
    </label>
    <button type="button" className={buttonClass} disabled={memory === state.memory.text} onClick={() => void act('memory', { text: memory, revision: state.memory.revision }, 'PUT')}>Enregistrer la mémoire</button>
  </div>;
}

function Brain({ projectPath }: { projectPath: string }) {
  const [brain, setBrain] = useState(projectPath);
  const [error, setError] = useState('');
  async function move() {
    try {
      setError('');
      await agentApi.setBrain(brain.trim());
      const session = await agentApi.openCentral();
      window.location.assign(`/session/${session.sessionId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }
  return <fieldset className="space-y-2">
    <legend className="text-[15px] text-foreground">Brain</legend>
    <p className="text-muted-foreground">Le dossier où l’agent central s’ouvre et tient votre profil (AGENTS.md), puis l’About.md et la Roadmap.json de chaque dossier. Choisissez un dossier vide ou nouveau, jamais un dossier juridique : tout le contenu du brain y est déplacé.</p>
    <div className="flex gap-2"><input aria-label="Emplacement du brain" className={inputClass} value={brain} onChange={(event) => setBrain(event.target.value)} />
      <button type="button" className={buttonClass} disabled={!brain.trim() || brain.trim() === projectPath} onClick={() => void move()}>Déplacer</button></div>
    {error && <p role="alert" className="text-sm">{error}</p>}
  </fieldset>;
}

function PositiveIntegerSetting({ label, value, onSave }: { label: string; value: number; onSave: (value: number) => Promise<unknown> }) {
  const input = useRef<HTMLInputElement>(null);
  const focused = useRef(false);
  const savedValue = useRef(value);
  useEffect(() => {
    savedValue.current = value;
    if (!focused.current && input.current) input.current.value = String(value);
  }, [value]);
  const save = () => {
    focused.current = false;
    const next = Number(input.current?.value);
    if (!Number.isInteger(next) || next < 1) {
      if (input.current) input.current.value = String(savedValue.current);
      return;
    }
    if (next === savedValue.current) {
      if (input.current) input.current.value = String(next);
      return;
    }
    void onSave(next).then(result => {
      if (result === null && input.current) input.current.value = String(savedValue.current);
    });
  };
  return <label className="block text-muted-foreground">{label}<input ref={input} type="number" min={1} step={1} className={`${inputClass} mt-1`} defaultValue={value}
    onFocus={() => { focused.current = true; }} onBlur={save} /></label>;
}

function Settings({ state, act }: { state: AgentState; act: AgentActions }) {
  const settings = state.settings;
  const connected = new Set(state.providers.filter((provider) => provider.authenticated).map((provider) => provider.provider));
  const effectiveProvider = settings.orchestratorProvider === 'auto'
    ? state.orchestrator.provider ?? PROVIDERS.find((provider) => connected.has(provider))
    : settings.orchestratorProvider;
  const [folder, setFolder] = useState('');
  const save = (patch: Partial<AgentSettings>) => void act('settings', patch, 'PUT');
  const providerOptions = ['auto', ...PROVIDERS].map((value) => <option key={value} value={value} disabled={value !== 'auto' && !connected.has(value as AgentProvider)}>
    {PROVIDER_LABELS[value]}{value !== 'auto' && !connected.has(value as AgentProvider) ? ' (non connecté)' : ''}</option>);
  return <div className="space-y-5 overflow-y-auto px-5 py-4 text-sm">
    <fieldset className="space-y-2">
      <legend className="text-[15px] text-foreground">Agent</legend>
      <label className="block text-muted-foreground">Fournisseur<select className={`${inputClass} mt-1`} value={settings.orchestratorProvider} onChange={(event) => save({ orchestratorProvider: event.target.value as AgentSettings['orchestratorProvider'], orchestratorModel: '' })}>{providerOptions}</select></label>
      <label className="block text-muted-foreground">Modèle<ModelSelect className={`${inputClass} mt-1`} providers={effectiveProvider ? [effectiveProvider] : []} value={settings.orchestratorModel} onChange={(model) => save({ orchestratorModel: model })} /></label>
      <PositiveIntegerSetting label="Recycler la conversation après (tours)" value={settings.recycleAfter} onSave={value => act('settings', { recycleAfter: value }, 'PUT')} />
      <button type="button" className={buttonClass} onClick={() => void act('recycle')}>Recycler l’orchestrateur maintenant</button>
    </fieldset>
    <fieldset className="space-y-2">
      <legend className="text-sm text-foreground">Fils de discussion</legend>
      <label className="block text-muted-foreground">Fournisseur par défaut<select className={`${inputClass} mt-1`} value={settings.defaultProvider} onChange={(event) => save({ defaultProvider: event.target.value as AgentSettings['defaultProvider'] })}>
        {['chat', ...PROVIDERS].map((value) => <option key={value} value={value} disabled={value !== 'chat' && !connected.has(value as AgentProvider)}>
          {PROVIDER_LABELS[value]}{value !== 'chat' && !connected.has(value as AgentProvider) ? ' (non connecté)' : ''}</option>)}</select></label>
      {PROVIDERS.map((provider) => <div key={provider} className="grid grid-cols-[1fr_6rem] gap-2">
        <label className="block text-muted-foreground">Modèle {PROVIDER_LABELS[provider]}<ModelSelect className={`${inputClass} mt-1`} providers={[provider]} disabled={!connected.has(provider)} value={settings.defaultModels[provider] ?? ''}
          onChange={(model) => save({ defaultModels: { [provider]: model } })} /></label>
        <PositiveIntegerSetting label={`Simultanés ${PROVIDER_LABELS[provider]}`} value={settings.concurrency[provider]}
          onSave={value => act('settings', { concurrency: { [provider]: value } }, 'PUT')} />
      </div>)}
    </fieldset>
    {!state.central && <fieldset className="space-y-2">
      <legend className="text-[15px] text-foreground">Dossiers autorisés</legend>
      {settings.folders.length ? settings.folders.map((item) => <div key={item} className="flex items-center gap-2 text-foreground/80">
        <span className="min-w-0 flex-1 truncate">{item}</span>
        <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => save({ folders: settings.folders.filter((entry) => entry !== item) })}>Retirer</button>
      </div>) : <p className="text-muted-foreground">Seul le dossier du projet est autorisé.</p>}
      <div className="flex gap-2"><input className={inputClass} placeholder="/chemin/du/dossier" value={folder} onChange={(event) => setFolder(event.target.value)} />
        <button type="button" className={buttonClass} disabled={!folder.trim()} onClick={() => { save({ folders: [...settings.folders, folder.trim()] }); setFolder(''); }}>Ajouter</button></div>
    </fieldset>}
  </div>;
}

function ActiveFolders({ state, act }: { state: AgentState; act: AgentActions }) {
  const settings = state.settings;
  const save = (patch: Partial<AgentSettings>) => void act('settings', patch, 'PUT');
  const folders = [...state.dossiers].sort((a, b) => Number(b.selected) - Number(a.selected));
  return <fieldset className="space-y-2">
    <legend className="text-[15px] text-foreground">Dossiers actifs</legend>
    <p className="text-muted-foreground">Chaque fil travaille dans un seul de ces dossiers, et sa session y est rangée.</p>
    {folders.length ? folders.map((item) => <label key={item.path} className="flex items-center gap-2 text-foreground/80" title={item.path}>
      <input type="checkbox" checked={item.selected} onChange={() => save({ folders: item.selected ? settings.folders.filter((entry) => entry !== item.path) : [...settings.folders, item.path] })} />
      <span className="min-w-0 flex-1 truncate">{folderName(item.path)}</span>
    </label>) : <p className="text-muted-foreground">Aucun dossier pour l’instant.</p>}
  </fieldset>;
}

const DREAM_DEFAULTS: AgentDreamSettings = { enabled: false, provider: 'auto', model: '', cron: '0 3 * * *' };

function Dream({ state, act }: { state: AgentState; act: AgentActions }) {
  const dream = { ...DREAM_DEFAULTS, ...state.settings.dream };
  const connected = new Set(state.providers.filter((provider) => provider.authenticated).map((provider) => provider.provider));
  const save = (patch: Partial<AgentDreamSettings>) => void act('settings', { dream: patch }, 'PUT');
  const run = state.dream;
  return <div className="space-y-5 overflow-y-auto px-5 py-4 text-sm">
    <p className="text-muted-foreground">Selon le cron réglé, l’agent central relit l’activité des fils de chaque dossier suivi et entretient son bundle OKF : un passage analyze, un passage organize, rien d’autre. Le compte rendu arrive dans le chat.</p>
    <label className="flex items-center gap-2 text-foreground"><input type="checkbox" checked={dream.enabled} onChange={(event) => save({ enabled: event.target.checked })} />Activer le dream</label>
    <label className="block text-muted-foreground">Fournisseur<select className={`${inputClass} mt-1`} value={dream.provider} onChange={(event) => save({ provider: event.target.value as AgentDreamSettings['provider'] })}>
      {['auto', ...PROVIDERS].map((value) => <option key={value} value={value} disabled={value !== 'auto' && !connected.has(value as AgentProvider)}>{PROVIDER_LABELS[value]}</option>)}
    </select></label>
    <label className="block text-muted-foreground">Modèle (vide = modèle par défaut)<input className={`${inputClass} mt-1`} defaultValue={dream.model} onBlur={(event) => event.target.value.trim() !== dream.model && save({ model: event.target.value.trim() })} /></label>
    <label className="block text-muted-foreground">Cron (minute, heure, jour du mois, mois, jour de la semaine)<input className={`${inputClass} mt-1`} defaultValue={dream.cron} onBlur={(event) => event.target.value.trim() !== dream.cron && save({ cron: event.target.value.trim() })} /></label>
    <button type="button" className={buttonClass} disabled={run?.running} onClick={() => void act('dream')}>{run?.running ? 'Dream en cours…' : 'Lancer maintenant'}</button>
    {run?.lastRunAt && <p className="text-muted-foreground">Dernier passage : <time dateTime={run.lastRunAt}>{new Date(run.lastRunAt).toLocaleString('fr-FR')}</time>{run.lastError ? ` · échec : ${run.lastError}` : ''}</p>}
    {run?.lastResult && !run.lastError && <p className="whitespace-pre-wrap text-foreground/80">{run.lastResult}</p>}
  </div>;
}

export function AgentPanel({ projectPath, projectId, panelActions, onShowSettings }: { projectPath: string; projectId: string; panelActions?: ReactNode; onShowSettings?: () => void }) {
  const { state, error, act } = useAgentState(projectPath);
  const [tab, setTab] = useState<AgentPanelTab>('threads');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [menu, setMenu] = useState<'filter' | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AgentThreadState | 'all'>('all');
  const [artifact, setArtifact] = useState<{ id: string; title: string; sessionId: string | null } | null>(null);
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const openThread = state?.threads.find((thread) => thread.id === openThreadId);
  const onTab = setTab;

  const active = state?.threads.filter((thread) => ACTIVE_THREAD_STATES.includes(thread.state)).length ?? 0;
  const onOpenArtifact = (url: string) => {
    const id = /^piecemaker:\/\/artifact\/([a-z][a-z0-9-]{2,63})$/.exec(url)?.[1];
    if (!id || !state) return;
    const entry = state.artifacts.find((item) => item.url === url);
    if (!entry) return;
    const deliverable = state.deliverables.find((item) => item.kind === 'artifact' && (item.ref === url || item.ref === id) && item.threadId);
    const sessionId = state.threads.find((thread) => thread.id === deliverable?.threadId)?.sessionId ?? null;
    setArtifact({ id, title: entry.title, sessionId });
  };

  const panelClass = 'pm-agent-panel flex h-full min-w-0 flex-col text-foreground';
  if (openThread?.sessionId) return <div className={panelClass} aria-label="Volet de l’agent">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <button type="button" aria-label="Retour aux fils de discussion" title="Retour aux fils de discussion" className="shrink-0 rounded-lg p-2 hover:bg-accent" onClick={() => setOpenThreadId(null)}>
          <ArrowLeft className="size-4" />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-sm font-medium">{openThread.title}</h2>
        {panelActions && <div className="flex shrink-0 items-center gap-1 [&_button]:p-1 [&_svg]:size-4">{panelActions}</div>}
      </header>
      <Suspense fallback={threadLoading}>
        <ThreadConversation key={openThread.sessionId} sessionId={openThread.sessionId} onShowSettings={onShowSettings} />
      </Suspense>
  </div>;

  return <div className={panelClass} aria-label="Volet de l’agent">
    <header className="relative flex min-h-12 shrink-0 flex-wrap items-center gap-1 border-b border-border px-3 py-1">
      <nav role="tablist" className="flex min-w-0 flex-wrap items-center gap-1">
        {(state?.central ? CENTRAL_TABS : TABS).map(([value, label, name]) => <button key={value} role="tab" type="button" aria-label={name} title={name} aria-selected={tab === value} onClick={() => onTab(value)}
          className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-1.5 text-left text-sm font-medium ${tab === value ? 'bg-muted text-foreground' : 'text-foreground/80 hover:text-foreground'}`}>
          <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>{value === 'threads' && active > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-500 px-1.5 text-xs text-white" aria-label={`${active} fils actifs`}>{active}</span>}
        </button>)}
      </nav>
      <button type="button" aria-label="Paramètres" title="Paramètres" aria-pressed={tab === 'settings'} className="shrink-0 rounded-lg p-1.5 hover:bg-accent" onClick={() => { setMenu(null); onTab('settings'); }}><SettingsIcon className="h-4 w-4" /></button>
      <span className="flex-1" />
      <button type="button" aria-label="Rechercher" aria-pressed={searching} className="shrink-0 rounded-lg p-2 text-foreground/80 hover:bg-accent" onClick={() => { setSearching(!searching); onTab('threads'); }}><Search className="h-[18px] w-[18px]" /></button>
      <button type="button" aria-label="Filtrer" aria-expanded={menu === 'filter'} className={`shrink-0 rounded-lg p-2 hover:bg-accent ${filter !== 'all' ? 'text-blue-500' : 'text-foreground/80'}`} onClick={() => setMenu(menu === 'filter' ? null : 'filter')}><Filter className="h-[18px] w-[18px]" /></button>
      {menu === 'filter' && <div role="menu" className="absolute right-2 top-full z-20 w-48 rounded-xl border border-border bg-popover p-1 shadow-xl">
        {(['all', ...Object.keys(THREAD_STATE_LABELS)] as Array<AgentThreadState | 'all'>).map((value) => <button key={value} role="menuitemradio" aria-checked={filter === value} type="button"
          className="block w-full rounded-lg px-3 py-1.5 text-left text-sm hover:bg-accent" onClick={() => { setFilter(value); setMenu(null); onTab('threads'); }}>{value === 'all' ? 'Tous les états' : THREAD_STATE_LABELS[value]}</button>)}
      </div>}
      {panelActions && <div className="flex shrink-0 items-center gap-1 [&_button]:p-1 [&_svg]:size-4">{panelActions}</div>}
    </header>
    {artifact && <ProjectArtifactDialog project={projectPath} projectId={projectId} artifact={artifact} associatedSessionId={artifact.sessionId} onClose={() => setArtifact(null)} />}
    {error && <p role="alert" className="px-4 py-2 text-sm">{error}</p>}
    {tab === 'custom' && <ProjectCustomView key={projectPath} project={projectPath} />}
    {tab !== 'custom' && !state && !error && <p className="px-4 py-8 text-center text-sm">Chargement de PieceMaker Agent…</p>}
    {tab !== 'custom' && state && <>
      {searching && tab === 'threads' && <div className="border-b border-border px-4 py-2"><input autoFocus aria-label="Rechercher un fil" className={inputClass} placeholder="Rechercher un fil" value={query} onChange={(event) => setQuery(event.target.value)} /></div>}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'threads' && <ProjectArtifactCards project={projectPath} projectId={projectId} artifacts={state.artifacts} onOpen={onOpenArtifact} />}
        {tab === 'threads' && <Threads state={state} act={act} query={query} filter={filter} onOpen={setOpenThreadId} />}
        {tab === 'context' && <Context state={state} act={act} projectPath={projectPath} onTab={onTab} onOpenArtifact={onOpenArtifact} />}
        {tab === 'settings' && <>
          {state.central && <nav role="tablist" aria-label="Paramètres de l’agent" className="flex flex-wrap gap-1 border-b border-border px-4 py-2">
            {SETTINGS_TABS.map(([value, label]) => <button key={value} role="tab" type="button" aria-selected={settingsTab === value} onClick={() => setSettingsTab(value)}
              className={`rounded-lg px-3 py-1 text-sm ${settingsTab === value ? 'bg-muted text-foreground' : 'text-foreground/80 hover:text-foreground'}`}>{label}</button>)}
          </nav>}
          {state.central ? <>
            {settingsTab === 'general' && <Settings state={state} act={act} />}
            {settingsTab === 'instructions' && <Instructions state={state} act={act} />}
            {settingsTab === 'dream' && <Dream state={state} act={act} />}
            {settingsTab === 'brain' && <Brain projectPath={projectPath} />}
            {settingsTab === 'folders' && <ActiveFolders state={state} act={act} />}
          </> : <><Instructions state={state} act={act} /><Settings state={state} act={act} /></>}
        </>}
        {tab === 'scheduled' && <AgentScheduled state={state} act={act} onOpenArtifact={onOpenArtifact} />}
        {tab === 'library' && state.central && <Library />}
      </div>
    </>}
  </div>;
}
