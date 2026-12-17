export const STYLES = `
.pma { --pma-bg:hsl(var(--background)); --pma-fg:hsl(var(--foreground)); --pma-muted:hsl(var(--muted-foreground)); --pma-line:hsl(var(--border)); --pma-card:hsl(var(--card)); --pma-soft:hsl(var(--muted)); --pma-accent:var(--piecemaker-blue,rgb(0 136 255)); --pma-danger:#9f3b3b; height:100%; min-width:0; container-type:inline-size; display:flex; flex-direction:column; background:var(--pma-bg); color:var(--pma-fg); font:14px/1.45 var(--piecemaker-font-ui,Inter,ui-sans-serif,system-ui,sans-serif); overflow:auto; }
.pma[data-theme="dark"] { --pma-danger:#d7a3a3; }
.pma-bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:10px 16px; border-bottom:1px solid var(--pma-line); position:sticky; top:0; background:var(--pma-bg); z-index:1; }
.pma-bar h2 { font-size:14px; font-weight:600; margin:0; flex:1 1 100px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pma button,.pma select { min-height:28px; font:500 12px var(--piecemaker-font-ui,Inter,ui-sans-serif,system-ui,sans-serif); color:var(--pma-fg); background:hsl(var(--card)); border:1px solid var(--pma-line); border-radius:9999px; padding:4px 12px; cursor:pointer; }
.pma button:hover { background:var(--pma-soft); }
.pma button:focus-visible,.pma select:focus-visible,.pma-card:focus-visible { outline:2px solid var(--pma-accent); outline-offset:2px; }
.pma button[aria-pressed="true"],.pma button[aria-selected="true"] { color:var(--pma-fg); box-shadow:inset 0 0 0 1px var(--pma-accent); }
.pma button:disabled { opacity:.45; cursor:not-allowed; }
.pma-tabs { display:flex; flex-wrap:wrap; gap:3px; padding:3px; border:1px solid var(--pma-line); border-radius:9999px; background:var(--pma-card); }
.pma-tabs button { border:0; background:transparent; color:var(--pma-muted); }
.pma-tabs button[aria-selected="true"] { color:var(--pma-fg); background:var(--pma-soft); box-shadow:none; }
.pma-pin,.pma-back { display:inline-flex; align-items:center; justify-content:center; flex:0 0 28px; width:28px; padding:0!important; color:var(--pma-muted)!important; }
.pma-pin[aria-pressed="true"] { color:var(--pma-accent)!important; }
.pma svg { width:16px; height:16px; display:block; }
.pma-danger { color:var(--pma-danger)!important; }
.pma-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr)); gap:12px; padding:16px; }
.pma-card { display:flex; min-width:0; gap:12px; align-items:flex-start; padding:14px; background:var(--pma-card); border:1px solid var(--pma-line); border-radius:12px; cursor:pointer; }
.pma-card:hover,.pma-card:focus-visible { border-color:var(--pma-accent); }
.pma-card-icon { display:flex; flex:0 0 32px; width:32px; height:32px; align-items:center; justify-content:center; border-radius:9px; background:var(--pma-soft); color:var(--pma-muted); }
.pma-card-icon svg { width:18px; height:18px; }
.pma-card-body { flex:1; min-width:0; overflow-wrap:anywhere; }
.pma-card h3 { font-size:14px; font-weight:600; margin:0 0 4px; }
.pma-card p { margin:0 0 6px; color:var(--pma-muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.pma-muted { color:var(--pma-muted); font-size:12px; }
.pma-empty,.pma-error { padding:24px 16px; color:var(--pma-muted); }
.pma-error { color:var(--pma-danger); padding:8px 16px; margin:0; }
.pma-notice { padding:8px 16px; margin:0; color:var(--pma-accent); border-bottom:1px solid var(--pma-line); font-size:12px; }
.pma-git { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:12px 16px 0; padding:10px 12px; background:var(--pma-card); border:1px solid var(--pma-line); border-radius:12px; }
.pma-git-info { flex:1; min-width:min(220px,100%); display:flex; flex-direction:column; gap:2px; font-size:12px; overflow-wrap:anywhere; }
.pma-git-info b { color:var(--pma-fg); }
.pma-git + .pma-grid { padding-top:12px; }
.pma-view { flex:1; display:grid; grid-template-columns:minmax(0,1fr); min-height:0; }
.pma-view.with-comments { grid-template-columns:minmax(280px,1fr) minmax(240px,300px); }
.pma-view iframe { width:100%; height:100%; min-width:0; min-height:480px; border:0; background:#fff; }
.pma-comments { min-width:0; border-left:1px solid var(--pma-line); padding:12px; overflow:auto; }
.pma-comments h3 { margin:0 0 8px; font-size:14px; }
.pma-comments form { display:flex; flex-direction:column; gap:6px; margin-bottom:12px; }
.pma-comments textarea { font:inherit; color:var(--pma-fg); background:var(--pma-card); border:1px solid var(--pma-line); border-radius:8px; padding:6px; resize:vertical; }
.pma-comments ul { list-style:none; margin:0; padding:0; }
.pma-thread { border:1px solid var(--pma-line); border-radius:10px; padding:8px; margin-bottom:8px; background:var(--pma-card); }
.pma-thread p { margin:0 0 4px; white-space:pre-wrap; overflow-wrap:anywhere; }
.pma-thread.resolved { opacity:.6; }
.pma-tag { display:inline-block; font-size:11px; color:var(--pma-accent); margin-bottom:4px; }
@container (max-width:680px) { .pma-view.with-comments { grid-template-columns:minmax(0,1fr); } .pma-comments { border-left:0; border-top:1px solid var(--pma-line); } }
@container (max-width:520px) { .pma-bar { padding:8px 10px; } .pma-view.with-comments { display:flex; flex-direction:column; } .pma-view iframe { min-height:55vh; flex:1 0 55vh; } .pma-comments { max-height:40vh; } .pma-grid { padding:12px 10px; } .pma-git { margin-inline:10px; } }
`;
