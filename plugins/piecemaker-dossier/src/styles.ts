export const PLUGIN_STYLES = `
.pmd-root{
  height:100%;
  display:flex;
  flex-direction:column;
  background:hsl(var(--background));
  color:var(--piecemaker-text,#374151);
  font:14px/1.45 var(--piecemaker-font-ui,Inter,ui-sans-serif,system-ui,sans-serif);
  --pmd-bg:hsl(var(--background));
  --pmd-surface:hsl(var(--card));
  --pmd-soft:hsl(var(--muted));
  --pmd-border:var(--piecemaker-border,#e5e7eb);
  --pmd-text:var(--piecemaker-text,#374151);
  --pmd-muted:var(--piecemaker-muted,#6b7280);
  --pmd-ink:var(--piecemaker-ink,#111827);
  --pmd-accent:var(--piecemaker-blue,rgb(0 136 255));
  --pmd-danger:#9f3b3b;
  --pmd-client:#a8d5b5;
  --pmd-client-ink:#4e7a5c;
  --pmd-adverse:#efb4b4;
  --pmd-adverse-ink:#9a5555;
  --pmd-tiers:#b3cdee;
  --pmd-tiers-ink:#55759e;
  --pmd-date:#f2d79c;
  --pmd-premise:#d6cbef;
  --pmd-radius:12px;
  --pmd-glass-bg:var(--liquid-glass-background-subtle,rgb(255 255 255 / .78));
  --pmd-glass-border:var(--liquid-glass-border-subtle,rgb(229 231 235 / .9));
  --pmd-glass-shadow:var(--liquid-glass-shadow-subtle,inset 0 1px 0 rgb(255 255 255 / .8),0 1px 2px rgb(15 23 42 / .05));
}
.pmd-root[data-theme=dark]{
  color:var(--pmd-text);
  --pmd-bg:hsl(var(--background));
  --pmd-surface:hsl(var(--card));
  --pmd-soft:hsl(var(--muted));
  --pmd-border:hsl(var(--border));
  --pmd-text:hsl(var(--foreground));
  --pmd-muted:hsl(var(--muted-foreground));
  --pmd-ink:hsl(var(--foreground));
  --pmd-danger:#d7a3a3;
  --pmd-client:#7fae8d;
  --pmd-client-ink:#b7dcc2;
  --pmd-adverse:#c98a8a;
  --pmd-adverse-ink:#f0c4c4;
  --pmd-tiers:#87a6cc;
  --pmd-tiers-ink:#c3d7f0;
  --pmd-date:#b8995a;
  --pmd-premise:#9686c2;
  --pmd-glass-bg:var(--liquid-glass-background-subtle,rgb(24 28 36 / .72));
  --pmd-glass-border:var(--liquid-glass-border-subtle,rgb(255 255 255 / .08));
  --pmd-glass-shadow:var(--liquid-glass-shadow-subtle,inset 0 1px 0 rgb(255 255 255 / .06),0 1px 2px rgb(0 0 0 / .35));
}
.pmd-root[data-theme=dark] .piecemaker-button--glass{color:var(--pmd-text)}
.pmd-header{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--pmd-border)}
.pmd-tabs{display:flex;align-items:center;gap:3px;padding:3px;border:1px solid var(--pmd-glass-border);border-radius:9999px;background:var(--pmd-glass-bg);box-shadow:var(--pmd-glass-shadow);backdrop-filter:blur(20px)}
.pmd-tab{display:flex;flex-shrink:0;align-items:center;gap:6px;height:1.75rem;box-sizing:border-box;border:0;border-radius:9999px;background:transparent;color:var(--pmd-muted);padding:0 .75rem;font:500 12px var(--piecemaker-font-ui,inherit);cursor:pointer;white-space:nowrap;outline:0}
.pmd-tab svg{width:14px;height:14px;flex-shrink:0}
.pmd-tab[aria-selected=true]{color:var(--pmd-ink);box-shadow:inset 0 0 0 1px rgb(var(--piecemaker-ink-rgb,17 24 39) / 22%);font-weight:600}
.pmd-tab:hover[aria-selected=false]{color:var(--pmd-text);background:rgb(255 255 255 / 10%)}
.pmd-button{display:inline-flex;align-items:center;justify-content:center;gap:.375rem;height:1.75rem;padding-inline:.75rem;border:1px solid var(--pmd-glass-border);border-radius:9999px;background:var(--pmd-glass-bg);box-shadow:var(--pmd-glass-shadow);color:var(--pmd-text);font:500 12px var(--piecemaker-font-ui,inherit);cursor:pointer;white-space:nowrap;backdrop-filter:blur(20px);transition:filter 150ms ease,transform 150ms ease}
.pmd-button:hover{filter:brightness(.97);color:var(--pmd-text)}
.pmd-button:active{transform:scale(.98)}
.pmd-button:disabled{cursor:not-allowed;opacity:.4}
.pmd-button-primary{background:rgb(3 7 18 / 88%);border-color:transparent;color:#fff;box-shadow:none;backdrop-filter:none}
.pmd-button-danger{color:var(--pmd-danger)}
.pmd-tab:focus-visible,.pmd-button:focus-visible,.pmd-icon-button:focus-visible,.pmd-profile-menu-trigger:focus-visible{outline:none;box-shadow:0 0 0 2px rgb(0 136 255 / 40%),0 0 0 4px var(--pmd-bg)}
.pmd-icon-button{display:inline-flex;align-items:center;justify-content:center;width:1.5rem;height:1.5rem;padding:0;border:0;border-radius:9999px;background:transparent;color:var(--pmd-muted);cursor:pointer}
.pmd-icon-button:hover{color:var(--pmd-text);background:var(--pmd-soft)}
.pmd-icon-button svg{display:block;width:16px;height:16px}
.pmd-spacer{flex:1}
.pmd-scan-status{margin-left:auto;display:flex;flex-shrink:0;align-items:center}
.pmd-mapping-validated{align-self:center;color:var(--pmd-muted);font-size:12px}
.pmd-scan-progress{display:flex;min-width:128px;align-items:center;gap:8px}
.pmd-scan-progress-label{white-space:nowrap;color:var(--pmd-muted);font-size:11px;font-variant-numeric:tabular-nums}
.pmd-scan-progress-track{display:block;flex:1;height:3px;overflow:hidden;border-radius:999px;background:var(--pmd-soft)}
.pmd-scan-progress-bar{display:block;height:100%;border-radius:999px;background:var(--pmd-accent);transition:width .5s}
.pmd-scan-cancel{display:flex;width:18px;height:18px;align-items:center;justify-content:center;border:0;border-radius:999px;background:transparent;color:var(--pmd-muted);cursor:pointer;font-size:14px;line-height:1}
.pmd-scan-cancel:hover{background:var(--pmd-soft);color:var(--pmd-text)}
.pmd-workspace{min-height:0;display:flex;flex:1;overflow:hidden}
.pmd-content{min-width:0;min-height:0;flex:1;overflow:auto;padding:22px 24px}
.pmd-content:has(.pmd-general){padding:18px 22px}
.pmd-toolbar{display:flex;align-items:flex-end;gap:12px;margin-bottom:20px}
.pmd-title{margin:0;font-family:var(--piecemaker-font-editorial,Inter,ui-sans-serif,system-ui,sans-serif);font-size:1.35rem;font-weight:500;letter-spacing:-.02em;color:var(--pmd-ink)}
.pmd-subtitle{margin-top:4px;color:var(--pmd-muted);font-size:12px}
.pmd-error{margin:12px 22px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--pmd-danger) 35%,var(--pmd-border));border-radius:10px;background:color-mix(in srgb,var(--pmd-danger) 6%,var(--pmd-surface));color:var(--pmd-danger);font-size:13px}
.pmd-empty,.pmd-no-parties{min-height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--pmd-muted)}
.pmd-no-parties{border:1px dashed var(--pmd-border);border-radius:16px;background:color-mix(in srgb,var(--pmd-soft) 40%,transparent);padding:32px 24px}
.pmd-no-parties svg{width:22px;height:22px;color:var(--pmd-muted)}
.pmd-no-parties h3{margin:14px 0 0;font-size:1.35rem;font-weight:500;color:var(--pmd-ink)}
.pmd-no-parties p{max-width:380px;margin:8px 0 18px;font-size:13px;line-height:1.6}
.pmd-card{background:var(--pmd-surface);border:1px solid var(--pmd-border);border-radius:var(--pmd-radius);padding:14px 16px}
.pmd-card-head{display:flex;gap:10px;align-items:flex-start}
.pmd-card-title{font-size:14px;font-weight:600;line-height:1.35;overflow-wrap:anywhere;color:var(--pmd-ink)}
.pmd-agents-button{display:inline-flex;align-items:center;gap:6px}
.pmd-general{display:flex;min-height:0;height:100%;flex-direction:column;gap:18px;container:pmd-general / inline-size}
.pmd-party-layout{display:grid;min-height:0;grid-template-columns:minmax(0,1fr) minmax(220px,300px);flex:1;gap:22px}
.pmd-party-layout[data-tiers-collapsed=true]{grid-template-columns:minmax(0,1fr) 40px}
.pmd-party-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;min-height:0;overflow:auto;align-content:start}
.pmd-party-column{display:flex;flex-direction:column;gap:12px}
.pmd-party-column>h3{margin:0 2px 2px;font-size:1.2rem;font-weight:500;letter-spacing:-.02em;color:var(--pmd-ink)}
.pmd-column-empty{border:1px dashed var(--pmd-border);border-radius:var(--pmd-radius);padding:14px 16px;color:var(--pmd-muted);font-size:12px}
button.pmd-column-empty{display:flex;width:100%;box-sizing:border-box;flex-direction:column;align-items:flex-start;gap:4px;background:transparent;font:inherit;text-align:left;cursor:pointer}
button.pmd-column-empty:hover{border-color:color-mix(in srgb,var(--pmd-accent) 40%,var(--pmd-border));background:color-mix(in srgb,var(--pmd-soft) 55%,transparent)}
button.pmd-column-empty[data-drop-active=true]{border-color:var(--pmd-accent);background:color-mix(in srgb,var(--pmd-accent) 6%,var(--pmd-surface))}
button.pmd-column-empty span{font-size:12px;color:var(--pmd-text)}
button.pmd-column-empty small{color:var(--pmd-muted);font-size:11px}
.pmd-profile-card{position:relative;display:flex;flex-direction:column;overflow:visible;border:1px solid var(--pmd-border);border-radius:16px;background:var(--pmd-surface);box-shadow:var(--pmd-glass-shadow)}
.pmd-profile-card:has(.pmd-profile-menu[data-open=true]){z-index:20}
.pmd-profile-card[data-side=client]{border-left:3px solid var(--pmd-client)}
.pmd-profile-card[data-side=adverse]{border-left:3px solid var(--pmd-adverse)}
.pmd-profile-card[data-side=neutral]{border-left:3px solid var(--pmd-tiers)}
.pmd-profile-accent{display:none}
.pmd-profile-card .pmd-card-head{padding:14px 16px 10px}
.pmd-kind-icon{display:flex;width:36px;height:36px;flex:0 0 36px;align-items:center;justify-content:center;border-radius:10px;background:var(--pmd-soft);color:var(--pmd-muted)}
.pmd-kind-icon svg{width:18px;height:18px}
.pmd-profile-heading{min-width:0;flex:1}
.pmd-profile-kind{margin-top:3px;color:var(--pmd-muted);font-size:11px}
.pmd-profile-menu-wrap{position:relative;margin-left:auto}
.pmd-profile-menu-trigger{display:flex;width:28px;height:28px;align-items:center;justify-content:center;border:0;border-radius:999px;background:transparent;color:var(--pmd-muted);cursor:pointer}
.pmd-profile-menu-trigger:hover{background:var(--pmd-soft);color:var(--pmd-text)}
.pmd-profile-menu-trigger svg{width:16px;height:16px}
.pmd-profile-menu{position:absolute;z-index:8;top:32px;right:0;display:none;min-width:156px;border:1px solid var(--pmd-glass-border);border-radius:12px;background:var(--pmd-bg);padding:4px;box-shadow:0 12px 32px rgb(15 23 42 / .12)}
.pmd-profile-menu[data-open=true]{display:block}
.pmd-profile-menu button{display:flex;width:100%;align-items:center;gap:8px;border:0;border-radius:8px;background:transparent;color:var(--pmd-text);padding:8px 10px;font:inherit;font-size:12px;text-align:left;cursor:pointer}
.pmd-profile-menu button:hover{background:var(--pmd-soft)}
.pmd-profile-menu button svg{width:14px;height:14px}
.pmd-profile-menu .pmd-menu-danger{color:var(--pmd-danger)}
.pmd-party-line{padding:0 16px 12px}
.pmd-party-badge{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--pmd-glass-border);border-radius:999px;background:var(--pmd-glass-bg);padding:4px 6px 4px 10px;color:var(--pmd-muted);font-size:11px;font-weight:500}
.pmd-party-badge[data-side=client]{border-color:color-mix(in srgb,var(--pmd-client) 60%,transparent);background:color-mix(in srgb,var(--pmd-client) 22%,var(--pmd-surface));color:var(--pmd-client-ink)}
.pmd-party-badge[data-side=adverse]{border-color:color-mix(in srgb,var(--pmd-adverse) 60%,transparent);background:color-mix(in srgb,var(--pmd-adverse) 22%,var(--pmd-surface));color:var(--pmd-adverse-ink)}
.pmd-party-badge-remove{display:flex;width:16px;height:16px;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:inherit;cursor:pointer;font:inherit;line-height:1}
.pmd-party-badge-remove:hover{background:var(--pmd-soft)}
.pmd-relations-box{margin:0 16px 12px;padding:10px;border:1px dashed var(--pmd-border);border-radius:12px;background:color-mix(in srgb,var(--pmd-soft) 35%,transparent)}
.pmd-relations-box:hover{border-color:color-mix(in srgb,var(--pmd-accent) 35%,var(--pmd-border))}
.pmd-related{display:flex;align-items:flex-start;gap:8px;border:1px solid var(--pmd-border);border-radius:10px;background:var(--pmd-surface);padding:8px 10px}
.pmd-related>div{min-width:0;flex:1}
.pmd-related span,.pmd-related strong,.pmd-related small{display:block}
.pmd-related span{color:var(--pmd-muted);font-size:10px;letter-spacing:.04em;text-transform:uppercase}
.pmd-related strong{margin-top:3px;overflow-wrap:anywhere;font-size:12px;font-weight:600;color:var(--pmd-ink)}
.pmd-related small{margin-top:4px;color:var(--pmd-muted);font-size:11px}
.pmd-related>button{border:0;background:transparent;color:var(--pmd-muted);cursor:pointer}
.pmd-related>button:hover{color:var(--pmd-danger)}
.pmd-related-separator{height:8px}
.pmd-relation-empty,.pmd-drop-hint{text-align:center;color:var(--pmd-muted);font-size:11px;line-height:1.45}
.pmd-drop-hint{margin-top:8px;font-size:10px}
.pmd-hint{margin:0;color:var(--pmd-muted);font-size:12px;line-height:1.5}
.pmd-company-enrichment{margin:0 16px 14px;padding-top:10px;border-top:1px solid var(--pmd-border)}
.pmd-company-enrichment-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.pmd-company-enrichment-row p{min-width:0;flex:1 1 120px;margin:0;color:var(--pmd-muted);font-size:11px}
.pmd-company-enrichment-row .pmd-button{height:28px;padding:0 10px;font-size:11px}
.pmd-company-enrichment-row .pmd-button svg{width:14px;height:14px}
.pmd-party-history{min-width:0;font-size:12px;line-height:1.5;overflow-wrap:anywhere;cursor:auto}
.pmd-registry{grid-column:1/-1;color:var(--pmd-muted);font-size:11px}
.pmd-profile-card .pmd-registry{margin-top:8px}
.pmd-party-history .pmd-company-result-link{margin-top:0}
.pmd-party-history h4,.pmd-party-history p{margin:0;font-size:inherit}
.pmd-party-history small,.pmd-party-history li div,.pmd-party-history p{color:var(--pmd-muted)}
.pmd-party-history summary{cursor:pointer;font-weight:600;padding:4px 0}
.pmd-party-history ol{list-style:none;padding:0;margin:0;max-height:300px;overflow:auto}
.pmd-party-history li{padding:9px 0;border-top:1px solid var(--pmd-border)}
.pmd-party-history pre{max-height:180px;overflow:auto;white-space:pre-wrap;font:inherit}
.pmd-bodacc-accordion{border:1px solid var(--pmd-border);border-radius:10px;overflow:hidden;background:color-mix(in srgb,var(--pmd-soft) 30%,transparent)}
.pmd-bodacc-accordion summary{padding:8px 12px;color:var(--pmd-muted);font-size:11px;cursor:pointer}
.pmd-bodacc-content{padding:0 12px 12px}
.pmd-bodacc-status,.pmd-bodacc-summary{margin:8px 0 0;color:var(--pmd-muted);font-size:11px}
.pmd-bodacc-error{color:var(--pmd-danger)}
.pmd-company-result-link{display:inline-block;margin-top:8px;color:var(--pmd-accent);font-size:11px}
.pmd-company-result{display:grid;gap:8px;border-bottom:1px solid var(--pmd-border);padding:12px 2px}
.pmd-company-result:last-child{border-bottom:0}
.pmd-company-result h4{margin:0;font-size:13px;font-weight:600;color:var(--pmd-ink)}
.pmd-company-result>p{margin:0;color:var(--pmd-muted);font-size:11px;line-height:1.45}
.pmd-company-fields{display:grid;gap:5px;margin:0}
.pmd-company-fields div{display:grid;grid-template-columns:min(42%,110px) minmax(0,1fr);gap:7px;font-size:11px}
.pmd-company-fields dt{overflow-wrap:anywhere;color:var(--pmd-muted);font-size:10px;letter-spacing:.04em;text-transform:uppercase}
.pmd-company-fields dd{min-width:0;margin:0;overflow-wrap:anywhere}
.pmd-company-result details{font-size:11px}
.pmd-company-result details summary{color:var(--pmd-muted);cursor:pointer}
.pmd-company-result details pre{max-height:180px;overflow:auto;margin:7px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--pmd-muted);font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.pmd-company-validate{width:100%;font-size:11px}
.pmd-tiers-column{display:flex;min-width:0;min-height:0;flex-direction:column;overflow:hidden;border:1px solid var(--pmd-border);border-radius:16px;background:var(--pmd-surface)}
.pmd-tiers-toggle{display:flex;min-height:46px;flex-shrink:0;align-items:center;gap:8px;border:0;border-bottom:1px solid var(--pmd-border);background:transparent;color:var(--pmd-text);padding:10px 14px;text-align:left;cursor:pointer}
.pmd-tiers-toggle:hover{background:var(--pmd-soft)}
.pmd-tiers-chevron{width:15px;height:15px;flex-shrink:0;color:var(--pmd-muted)}
.pmd-tiers-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;font-family:var(--piecemaker-font-editorial,Inter,ui-sans-serif,system-ui,sans-serif);font-size:1.05rem;font-weight:500;letter-spacing:-.02em;text-transform:none;color:var(--pmd-ink)}
.pmd-tiers-count{display:flex;min-width:22px;height:22px;align-items:center;justify-content:center;margin-left:auto;border:1px solid var(--pmd-border);border-radius:999px;background:var(--pmd-soft);color:var(--pmd-muted);font-size:10px;font-weight:500}
.pmd-tiers-content{display:flex;flex:1;flex-direction:column;gap:8px;min-height:0;overflow:auto;padding:10px;scrollbar-width:thin;scrollbar-color:var(--pmd-border) transparent}
.pmd-tiers-column[data-collapsed=true] .pmd-tiers-toggle{height:100%;flex-direction:column;justify-content:flex-start;padding:12px 7px;border-bottom:0}
.pmd-tiers-column[data-collapsed=true] .pmd-tiers-label{display:none}
.pmd-tiers-column[data-collapsed=true] .pmd-tiers-toggle .pmd-tiers-count{margin-left:0}
.pmd-tiers-column[data-collapsed=true] .pmd-tiers-content{display:none}
.pmd-tiers-content>.pmd-profile-card{min-height:0;flex-shrink:0;border-radius:12px;box-shadow:none}
.pmd-tiers-content>.pmd-profile-card .pmd-card-head{align-items:center;gap:8px;padding:10px 10px 10px 12px}
.pmd-tiers-content>.pmd-profile-card .pmd-kind-icon{width:30px;height:30px;flex-basis:30px;border-radius:8px}
.pmd-tiers-content>.pmd-profile-card .pmd-kind-icon svg{width:15px;height:15px}
.pmd-tiers-content>.pmd-profile-card .pmd-card-title{font-size:12px}
.pmd-tiers-content>.pmd-profile-card .pmd-profile-kind{font-size:10px}
.pmd-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:22px}
.pmd-metric{padding:14px 16px;border:1px solid var(--pmd-border);border-radius:14px;background:var(--pmd-surface);box-shadow:var(--pmd-glass-shadow)}
.pmd-metric strong{display:block;font-family:var(--piecemaker-font-editorial,Inter,ui-sans-serif,system-ui,sans-serif);font-size:1.6rem;font-weight:500;letter-spacing:-.03em;color:var(--pmd-ink)}
.pmd-metric span{color:var(--pmd-muted);font-size:11px}
.pmd-okf-graph-wrap{position:relative;display:flex;flex:1;min-height:0;background:var(--pmd-bg);overflow:hidden}
.pmd-okf-graph-wrap>.pmd-empty{flex:1;min-height:0}
.pmd-okf-graph{flex:1 1 0;min-width:0;height:100%}
.pmd-okf-detail{flex:0 1 360px;min-width:260px;box-sizing:border-box;height:100%;overflow:auto;border-left:1px solid var(--pmd-border);background:var(--pmd-surface);padding:18px 20px;color:var(--pmd-text);outline:0}
.pmd-fact-head{display:flex;align-items:flex-start;gap:8px}
.pmd-fact-title{flex:1;margin:0;font-size:16px;font-weight:600;line-height:1.35;color:var(--pmd-ink);overflow-wrap:anywhere}
.pmd-fact-head .pmd-icon-button{width:1.75rem;height:1.75rem;font-size:18px;flex-shrink:0}
.pmd-fact-meta{margin:4px 0 0;color:var(--pmd-muted);font-size:13px}
.pmd-fact-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 6px}
.pmd-fact-props{display:grid;grid-template-columns:minmax(90px,30%) 1fr;gap:10px 12px;margin:14px 0 0;font-size:13px}
.pmd-fact-props dt{color:var(--pmd-muted);padding-top:3px}
.pmd-fact-props dd{display:flex;flex-wrap:wrap;gap:6px;margin:0;min-width:0}
.pmd-fact-pill{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:3px 8px;border:0;border-radius:6px;background:var(--pmd-soft);color:var(--pmd-ink);font:500 12px var(--piecemaker-font-ui,inherit);text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
button.pmd-fact-pill{cursor:pointer}
button.pmd-fact-pill:hover{filter:brightness(.95)}
.pmd-fact-pill svg{width:13px;height:13px;flex-shrink:0}
.pmd-fact-pill-prefix{color:var(--pmd-muted);font-weight:400}
.pmd-fact-pill[data-side=client],.pmd-fact-pill[data-kind=client]{background:color-mix(in srgb,var(--pmd-client) 35%,var(--pmd-surface));color:var(--pmd-client-ink)}
.pmd-fact-pill[data-side=adverse],.pmd-fact-pill[data-kind=adverse]{background:color-mix(in srgb,var(--pmd-adverse) 35%,var(--pmd-surface));color:var(--pmd-adverse-ink)}
.pmd-fact-pill[data-side=tiers],.pmd-fact-pill[data-kind=tiers]{background:color-mix(in srgb,var(--pmd-tiers) 35%,var(--pmd-surface));color:var(--pmd-tiers-ink)}
.pmd-fact-pill[data-kind=value]{background:color-mix(in srgb,var(--pmd-premise) 40%,var(--pmd-surface))}
.pmd-fact-pill[data-kind=warning]{background:color-mix(in srgb,var(--pmd-date) 45%,var(--pmd-surface))}
.pmd-fact-pill[data-kind=muted]{color:var(--pmd-muted)}
.pmd-fact-section{margin-top:22px}
.pmd-fact-section h3{margin:0 0 8px;font-size:13px;font-weight:600;color:var(--pmd-ink)}
.pmd-fact-text{margin:6px 0 0;color:var(--pmd-muted);font-size:13px;line-height:1.5}
.pmd-fact-warning{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;background:color-mix(in srgb,var(--pmd-danger) 12%,var(--pmd-surface));color:var(--pmd-danger);font-size:12px;font-weight:500}
.pmd-fact-warning+.pmd-fact-text{margin-bottom:10px}
.pmd-fact-source{display:flex;width:100%;box-sizing:border-box;align-items:flex-start;gap:8px;padding:6px 4px;border-radius:8px;color:var(--pmd-text);font-size:13px}
.pmd-fact-source:hover{background:var(--pmd-soft)}
.pmd-fact-source>svg{width:16px;height:16px;flex-shrink:0;margin-top:1px;color:var(--pmd-danger)}
.pmd-fact-source-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.pmd-fact-source-title,.pmd-fact-file{padding:0;border:0;background:transparent;font:inherit;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.pmd-fact-source-title{font-weight:500;color:var(--pmd-ink)}
.pmd-fact-source-title:hover{text-decoration:underline}
.pmd-fact-file{color:var(--pmd-accent);font-size:12px}
.pmd-fact-file:hover{text-decoration:underline}
.pmd-fact-signature{color:var(--pmd-muted);font-size:11px}
.pmd-fact-source-label{color:var(--pmd-muted);font-size:11px}
.pmd-fact-quote{color:var(--pmd-muted);font-size:12px;line-height:1.45}
.pmd-okf-legend{position:absolute;right:12px;bottom:12px;z-index:4;display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;max-width:calc(100% - 24px);box-sizing:border-box;padding:6px 10px;border:1px solid var(--pmd-glass-border);border-radius:var(--pmd-radius);background:var(--pmd-glass-bg);backdrop-filter:blur(20px);color:var(--pmd-muted);font-size:11px}
.pmd-okf-legend a{color:var(--pmd-text);text-decoration:underline;text-underline-offset:2px}
.pmd-okf-legend a:hover{color:var(--pmd-accent)}
.pmd-okf-key svg{width:15px;height:15px}
.pmd-okf-key{display:inline-flex;align-items:center;gap:6px}
.pmd-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.pmd-badges{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.pmd-badge{background:var(--pmd-soft);border:1px solid var(--pmd-border);border-radius:4px;padding:1px 6px;color:var(--pmd-text);font-size:11px}
.pmd-badge-muted{color:var(--pmd-muted)}
.pmd-modal{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:20px;background:rgb(17 24 39 / .16)}
.pmd-dialog{width:min(680px,100%);max-height:85%;overflow:auto;border:1px solid var(--pmd-glass-border);border-radius:1rem;background:var(--pmd-bg);padding:20px;box-shadow:0 18px 50px rgb(15 23 42 / .12)}
.pmd-content:has(>.pmd-index-analysis,>.pmd-okf-graph-wrap){position:relative;display:flex;flex-direction:column;overflow:hidden;padding:0}
.pmd-index-analysis{flex:1;min-height:0;display:flex;flex-direction:column}
.pmd-index-analysis>.ptr-root{flex:1;min-height:0}
.pmd-dialog-compact{width:min(400px,100%);padding:22px}
.pmd-confirm{display:grid;gap:14px}
.pmd-confirm .pmd-title{font-size:1.25rem}
.pmd-confirm .pmd-form-actions{margin-top:2px}
.pmd-confirm-option{display:flex;align-items:flex-start;gap:8px;color:var(--pmd-muted);font-size:13px;cursor:pointer}
.pmd-form{display:grid;gap:12px}
.pmd-tree-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) auto auto;gap:8px;align-items:center}
.pmd-ontology-row{gap:8px}
.pmd-ontology-head{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center}
.pmd-ontology-name{font:600 15px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace}
.pmd-ontology-labels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pmd-form .pmd-ontology-labels label{grid-template-columns:auto minmax(0,1fr);align-items:center;gap:6px;font-size:14px}
.pmd-ontology-change-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pmd-proposals{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px;padding:8px 10px;border:1px solid var(--pmd-border);border-left:3px solid #c98a12;border-radius:6px;font-size:13px}
.pmd-proposals[hidden]{display:none}
.pmd-ontology-change-head h2,.pmd-ontology-change-head h3{margin:0}
.pmd-ontology-change{border:1px solid var(--pmd-border);border-radius:6px;padding:8px 10px;display:grid;gap:6px}
.pmd-ontology-change[data-change-kind="ajout"]{border-left:3px solid #2f8f4e}
.pmd-ontology-change[data-change-kind="suppression"]{border-left:3px solid #c0392b}
.pmd-ontology-change[data-change-kind="modification"]{border-left:3px solid #c98a12}
.pmd-ontology-change[data-decided]{opacity:.65}
.pmd-ontology-change-fields{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:2px 10px;margin:0;font-size:12px}
.pmd-ontology-change-fields dt{color:var(--pmd-muted)}
.pmd-ontology-change-fields dd{margin:0}
.pmd-ontology-change del{color:#c0392b;text-decoration:line-through}
.pmd-ontology-change ins{color:#2f8f4e;text-decoration:underline}
.pmd-ontology-decision{font-size:12px;color:var(--pmd-muted)}
.pmd-ontology-row-edited{outline:2px solid #c98a12;outline-offset:2px}
.pmd-form-section{display:grid;gap:12px;padding-bottom:16px;border-bottom:1px solid var(--pmd-border)}
.pmd-form-section:last-of-type{border-bottom:0;padding-bottom:0}
.pmd-form-section h3{margin:0;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--pmd-muted)}
.pmd-form-note{margin:0;color:var(--pmd-muted);font-size:12px;line-height:1.5}
.pmd-form label{display:grid;gap:5px;color:var(--pmd-muted);font-size:12px}
.pmd-form label[hidden]{display:none}
.pmd-input,.pmd-select,.pmd-textarea{width:100%;box-sizing:border-box;border:1px solid var(--pmd-border);border-radius:.75rem;background:var(--pmd-surface);color:var(--pmd-text);padding:9px 11px;font:inherit;box-shadow:none}
.pmd-input:focus,.pmd-select:focus,.pmd-textarea:focus,.pmd-mapping-input:focus{border-color:color-mix(in srgb,var(--pmd-accent) 55%,var(--pmd-border));outline:2px solid rgb(0 136 255 / 18%)}
.pmd-textarea{min-height:90px;resize:vertical}
.pmd-alias-editor{display:flex;min-height:42px;flex-wrap:wrap;align-items:center;gap:6px;border:1px solid var(--pmd-border);border-radius:10px;background:var(--pmd-surface);padding:6px}
.pmd-alias-pills{display:flex;flex-wrap:wrap;gap:6px}
.pmd-alias-pill{display:inline-flex;max-width:100%;align-items:center;gap:5px;border:1px solid var(--pmd-border);border-radius:999px;background:var(--pmd-soft);color:var(--pmd-text);padding:4px 6px 4px 9px;font-size:11px;overflow-wrap:anywhere}
.pmd-alias-pill button{display:inline-flex;width:17px;height:17px;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:var(--pmd-muted);padding:0;cursor:pointer;font:inherit;line-height:1}
.pmd-alias-pill button:hover{background:var(--pmd-bg);color:var(--pmd-danger)}
.pmd-alias-input{min-width:150px;flex:1;border:0;background:transparent;padding:4px;outline:0}
.pmd-current-relations{border:1px solid var(--pmd-border);border-radius:12px;background:color-mix(in srgb,var(--pmd-soft) 40%,transparent);padding:0 10px 10px}
.pmd-group{display:flex;align-items:center;gap:7px;margin:12px 0 9px;font-size:11px;color:var(--pmd-muted);letter-spacing:.04em;text-transform:uppercase}
.pmd-group-count{display:inline-flex;min-width:20px;height:20px;align-items:center;justify-content:center;border:1px solid var(--pmd-border);border-radius:999px;background:var(--pmd-surface);color:var(--pmd-muted);font-size:10px;letter-spacing:0}
.pmd-relation-list{display:grid;gap:7px}
.pmd-relation-row{display:flex;width:100%;box-sizing:border-box;align-items:center;gap:10px;border:1px solid var(--pmd-border);border-radius:10px;background:var(--pmd-surface);color:var(--pmd-text);padding:9px 10px;text-align:left}
.pmd-relation-copy{min-width:0;flex:1}
.pmd-relation-type,.pmd-relation-target,.pmd-relation-kind{display:block}
.pmd-relation-type{color:var(--pmd-muted);font-size:10px;font-weight:600;letter-spacing:.04em}
.pmd-relation-target{margin-top:3px;overflow-wrap:anywhere;font-size:12px;font-weight:600;color:var(--pmd-ink)}
.pmd-relation-kind{margin-top:3px;color:var(--pmd-muted);font-size:10px}
.pmd-relation-remove{display:flex;width:22px;height:22px;flex-shrink:0;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:var(--pmd-muted);padding:0;font:inherit;font-size:16px;line-height:1;cursor:pointer}
.pmd-relation-remove:hover{background:color-mix(in srgb,var(--pmd-danger) 10%,transparent);color:var(--pmd-danger)}
.pmd-form-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}
.pmd-profile-editor{--pmd-profile-surface:color-mix(in srgb,var(--pmd-surface) 85%,var(--pmd-soft));--pmd-profile-line:color-mix(in srgb,var(--pmd-border) 80%,var(--pmd-muted));--pmd-profile-tone:var(--pmd-tiers);--pmd-profile-tone-ink:var(--pmd-tiers-ink);min-width:0;container:pmd-profile / inline-size}
.pmd-profile-editor[data-side=client]{--pmd-profile-tone:var(--pmd-client);--pmd-profile-tone-ink:var(--pmd-client-ink)}
.pmd-profile-editor[data-side=adversaire]{--pmd-profile-tone:var(--pmd-adverse);--pmd-profile-tone-ink:var(--pmd-adverse-ink)}
.pmd-profile-editor[data-side=premise]{--pmd-profile-tone:var(--pmd-premise);--pmd-profile-tone-ink:var(--pmd-muted)}
.pmd-relation-open{font:inherit;cursor:pointer}
.pmd-relation-open:hover{border-color:var(--pmd-muted)}
.pmd-relation-quote{font-family:var(--piecemaker-font-editorial,Inter,ui-sans-serif,system-ui,sans-serif);font-size:13px;line-height:1.4}
.pmd-profile-card :is(.pmd-company-fields div,.pmd-company-fields dt,.pmd-related strong,.pmd-related small,.pmd-bodacc-accordion summary,.pmd-company-enrichment-row p,.pmd-party-history,.pmd-registry),
.pmd-profile-editor :is(.pmd-form label,.pmd-profile-field .pmd-input,.pmd-form .pmd-select,.pmd-form .pmd-profile-code,.pmd-profile-info .pmd-alias-input,.pmd-profile-info .pmd-alias-pill,.pmd-profile-variants,.pmd-relation-type,.pmd-relation-target,.pmd-relation-kind,.pmd-profile-mentions,.pmd-party-history,.pmd-registry){font-size:13px}
.pmd-profile-editor [hidden]{display:none!important}
.pmd-profile-editor .pmd-form{gap:12px}
.pmd-profile-identity{position:relative;display:flex;align-items:center;gap:14px;overflow:hidden;padding:14px 16px;border:1px solid color-mix(in srgb,var(--pmd-profile-tone) 65%,var(--pmd-border));border-radius:12px;background:linear-gradient(135deg,color-mix(in srgb,var(--pmd-profile-tone) 26%,var(--pmd-surface)),color-mix(in srgb,var(--pmd-profile-tone) 10%,var(--pmd-surface)))}
.pmd-profile-close{position:absolute;right:8px;top:8px}
.pmd-profile-avatar{display:flex;width:48px;height:48px;flex-shrink:0;align-items:center;justify-content:center;border:2px solid color-mix(in srgb,var(--pmd-profile-tone) 70%,var(--pmd-border));border-radius:50%;color:var(--pmd-profile-tone-ink)}
.pmd-profile-avatar svg{width:28px;height:28px}
.pmd-profile-identity-copy{position:relative;z-index:1;display:flex;min-width:0;flex:1;flex-direction:column;align-items:flex-start;gap:4px}
.pmd-profile-eyebrow{color:var(--pmd-profile-tone-ink);font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.pmd-profile-identity-copy strong{color:var(--pmd-ink);font-size:22px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.pmd-profile-kind{padding:2px 9px;border:1px solid color-mix(in srgb,var(--pmd-profile-tone) 60%,var(--pmd-border));border-radius:999px;background:color-mix(in srgb,var(--pmd-profile-tone) 15%,var(--pmd-surface));color:var(--pmd-profile-tone-ink);font-size:11px;font-weight:500}
.pmd-profile-watermark{width:48px;flex-shrink:0;color:var(--pmd-profile-tone-ink);opacity:.18}
.pmd-profile-watermark svg{display:block;width:100%;height:48px}
.pmd-profile-editor:not([data-kind=company]) .pmd-profile-watermark{display:none}
.pmd-profile-editor .pmd-profile-section{gap:8px;padding:12px 14px;border:1px solid var(--pmd-profile-line);border-radius:12px;background:var(--pmd-profile-surface)}
.pmd-profile-section h3{display:flex;align-items:center;gap:9px;padding-bottom:9px;border-bottom:1px solid var(--pmd-border);color:var(--pmd-ink);font-size:14px;font-weight:600;letter-spacing:0;text-transform:none}
.pmd-profile-section h3 svg,.pmd-profile-field>svg,.pmd-profile-type-icon svg{width:18px;height:18px;flex-shrink:0;color:var(--pmd-muted)}
.pmd-profile-section-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:9px;border-bottom:1px solid var(--pmd-border)}
.pmd-profile-section-heading h3{min-width:0;padding:0;border:0}
.pmd-profile-section-heading .pmd-button{flex-shrink:0}
.pmd-profile-type-icon{display:flex;flex-shrink:0}
.pmd-profile-info{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.pmd-profile-info label{min-width:0;gap:6px;padding:8px 0}
.pmd-profile-info label:nth-child(odd){padding-right:12px;border-right:1px solid var(--pmd-border)}
.pmd-profile-info label:nth-child(even){padding-left:12px}
.pmd-profile-info>label:nth-child(n+3),.pmd-profile-company-fields>label{border-top:1px solid var(--pmd-border)}
.pmd-profile-company-fields{display:contents}
.pmd-directors{grid-column:1/-1;min-width:0}
.pmd-directors .pmd-relation-row{flex-wrap:wrap;min-width:0}
.pmd-directors :is(input,select){min-width:0;padding:6px 8px}
.pmd-directors .pmd-relation-row>label:nth-child(n){flex:1 1 130px;padding:0;border:0}
.pmd-directors .pmd-relation-copy{flex:1 1 130px}
.pmd-directors>[data-add-director]{justify-self:start}
.pmd-profile-company-fields>label.pmd-profile-capital{grid-column:1/-1;padding-right:0;border-right:0}
.pmd-profile-field{display:flex;min-width:0;align-items:center;gap:9px}
.pmd-profile-field>.pmd-input,.pmd-profile-field>.pmd-select{min-width:0;border-color:transparent;border-radius:6px;background:transparent;padding:4px 2px;font-size:14px}
.pmd-profile-editor .pmd-input:focus,.pmd-profile-editor .pmd-select:focus{border-color:var(--pmd-muted);outline:2px solid color-mix(in srgb,var(--pmd-muted) 25%,transparent)}
.pmd-profile-editor .pmd-button:focus-visible,.pmd-profile-editor .pmd-icon-button:focus-visible{box-shadow:0 0 0 2px var(--pmd-muted),0 0 0 4px var(--pmd-bg)}
.pmd-profile-editor .pmd-profile-code{min-height:48px;resize:vertical;background:var(--pmd-soft);padding:6px 9px;font-size:11px;line-height:1.5;overflow-wrap:anywhere}
.pmd-profile-info .pmd-alias-editor{min-width:0;align-content:flex-start;border:0;background:transparent;padding:0}
.pmd-profile-info .pmd-alias-pills{display:contents}
.pmd-profile-info .pmd-alias-input{width:auto;min-width:140px;flex:1;padding:5px 0;font-size:11px}
.pmd-profile-info .pmd-alias-pill{font-size:12px}
.pmd-profile-variants{display:flex;grid-column:1/-1;min-width:0;flex-direction:column;gap:6px;padding:8px 0;border-top:1px solid var(--pmd-border);color:var(--pmd-muted);font-size:12px}
.pmd-profile-role-fields,.pmd-profile-link-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.pmd-profile-role-fields{padding-top:10px;border-top:1px solid var(--pmd-border)}
.pmd-profile-role-fields:has([data-position-field][hidden]){grid-template-columns:minmax(0,1fr)}
.pmd-profile-role-fields .pmd-select,.pmd-profile-link-fields .pmd-select{padding:6px 8px;font-size:12px}
.pmd-profile-role-fields label,.pmd-profile-link-fields label{min-width:0}
.pmd-profile-editor .pmd-current-relations{border:0;background:transparent;padding:0}
.pmd-profile-mentions{color:var(--pmd-muted);font-size:12px}
.pmd-profile-mentions summary{cursor:pointer}
.pmd-profile-mentions[open] summary{margin-bottom:6px}
.pmd-profile-editor .pmd-form-actions{margin:0;padding-top:14px;border-top:1px solid var(--pmd-border)}
@container pmd-profile (max-width:480px){.pmd-profile-watermark{display:none}.pmd-profile-identity-copy strong{font-size:18px}}
@container pmd-profile (max-width:400px){.pmd-profile-info{grid-template-columns:minmax(0,1fr)}.pmd-profile-info label:nth-child(n){padding:8px 0;border-right:0}.pmd-profile-info>label+label{border-top:1px solid var(--pmd-border)}.pmd-profile-link-fields{grid-template-columns:minmax(0,1fr)}}
.pmd-terms-editor{display:grid;gap:4px}
.pmd-terms-list{max-height:340px;overflow-y:auto;align-content:flex-start}
.pmd-terms-status{min-height:16px;color:var(--pmd-muted);font-size:12px}
.pmd-terms-status[data-error=true]{color:var(--pmd-danger)}
.pmd-party-picker{width:100%}
.pmd-party-picker-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pmd-party-picker-option{display:flex;align-items:center;gap:10px;border:1px solid var(--pmd-border);border-radius:12px;background:var(--pmd-surface);color:var(--pmd-text);padding:12px;text-align:left;cursor:pointer}
.pmd-party-picker-option:hover{border-color:color-mix(in srgb,var(--pmd-accent) 35%,var(--pmd-border));background:var(--pmd-soft)}
.pmd-party-picker-option strong,.pmd-party-picker-option small{display:block}
.pmd-party-picker-option strong{font-size:13px;font-weight:600;color:var(--pmd-ink)}
.pmd-party-picker-option small{margin-top:3px;color:var(--pmd-muted);font-size:11px}
.pmd-party-picker-icon{display:flex;width:32px;height:32px;flex-shrink:0;align-items:center;justify-content:center;border-radius:9px;background:var(--pmd-soft);color:var(--pmd-muted);font-size:16px}
.pmd-siren-suggestions{display:grid;gap:4px;margin-top:4px;padding:5px;border:1px solid var(--pmd-border);border-radius:10px;background:var(--pmd-bg);box-shadow:0 8px 20px rgb(15 23 42 / .08)}
.pmd-siren-suggestion{border:0;border-radius:7px;background:transparent;color:var(--pmd-text);padding:7px 8px;font:inherit;font-size:12px;text-align:left;cursor:pointer}
.pmd-siren-suggestion:hover{background:var(--pmd-soft)}
.pmd-siren-no-match{padding:6px;color:var(--pmd-muted);font-size:11px}
.pmd-dialog:has(.pmd-mapping-dialog){display:flex;width:min(1024px,100%);max-height:90%;overflow:hidden;padding:0}
.pmd-mapping-dialog{display:flex;min-height:0;width:100%;flex-direction:column}
.pmd-mapping-header,.pmd-mapping-footer{display:flex;flex-shrink:0;align-items:center;gap:10px;padding:16px 20px}
.pmd-mapping-header{border-bottom:1px solid var(--pmd-border)}
.pmd-mapping-header h2{flex:1;margin:0;font-size:1.3rem;font-weight:500;letter-spacing:-.02em;color:var(--pmd-ink)}
.pmd-review{margin:0 0 16px;padding:14px 16px;background:var(--pmd-soft);border-radius:var(--pmd-radius)}
.pmd-review-top,.pmd-review-item,.pmd-review-filters{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.pmd-review [role=status]:not(:empty){font-size:12px;color:var(--pmd-muted);margin-top:8px}
.pmd-review [data-tone="0"]{--tone:#e3a133}
.pmd-review [data-tone="1"]{--tone:#cd7171}
.pmd-review [data-tone="2"]{--tone:var(--pmd-accent)}
.pmd-review [data-tone="3"]{--tone:#47a482}
.pmd-review [data-tone="4"]{--tone:var(--pmd-muted)}
.pmd-review-chart{display:flex;gap:2px;height:9px;overflow:hidden;border-radius:20px;margin:14px 0 9px}
.pmd-review-chart span{background:var(--tone)}
.pmd-review-filters{justify-content:flex-start;margin-bottom:10px;gap:4px}
.pmd-review-filters button{display:inline-flex;align-items:center;gap:5px;border:1px solid transparent;border-radius:20px;padding:4px 8px;cursor:pointer;background:var(--pmd-surface);color:var(--pmd-text);font-size:12px}
.pmd-review-filters button:before{content:'';background:var(--tone);height:8px;width:8px;border-radius:50%}
.pmd-review-filters [aria-pressed=true]{border-color:var(--tone)}
.pmd-review-items{max-height:34vh;overflow:auto;border-radius:10px}
.pmd-review-item{background:var(--pmd-surface);border-left:3px solid var(--tone);padding:10px 12px;font-size:12px;margin-bottom:2px}
.pmd-review-item details{flex:1;min-width:min(100%,210px);overflow-wrap:anywhere}
.pmd-review-item summary{cursor:pointer}
.pmd-review-item summary span{margin-left:8px;color:var(--pmd-muted)}
.pmd-review-item select{background:var(--pmd-bg);color:var(--pmd-ink);font:inherit;border:1px solid var(--pmd-border);padding:5px;border-radius:8px}
.pmd-mapping-dialog [hidden]{display:none!important}
.pmd-mapping-row.pmd-uncertain{border-left:3px solid #e3a133}
.pmd-mapping-footer{flex-wrap:wrap;justify-content:flex-end;border-top:1px solid var(--pmd-border)}
.pmd-mapping-body{min-height:0;flex:1;overflow:auto;padding:18px 20px}
.pmd-mapping-body>p{margin:0 0 20px;color:var(--pmd-muted);font-size:12px;line-height:1.55}
.pmd-mapping-category+.pmd-mapping-category{margin-top:22px}
.pmd-mapping-category>header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.pmd-mapping-category h3{margin:0;font-size:13px;font-weight:600;color:var(--pmd-ink)}
.pmd-mapping-category h3 span{margin-left:7px;color:var(--pmd-muted);font-size:12px;font-weight:400}
.pmd-mapping-category>div{display:grid;gap:8px}
.pmd-mapping-category{--pmd-mapping-columns:minmax(0,1fr) minmax(0,1.5fr) 32px}
.pmd-mapping-category[data-kind=company]{--pmd-mapping-columns:minmax(0,1fr) minmax(0,.7fr) minmax(0,1.5fr) 32px}
.pmd-mapping-legend{display:grid;grid-template-columns:var(--pmd-mapping-columns);gap:8px;padding:0 8px 6px;color:var(--pmd-muted);font-size:10px;letter-spacing:.04em;text-transform:uppercase}
.pmd-mapping-row{display:grid!important;grid-template-columns:var(--pmd-mapping-columns);gap:8px;align-items:start;width:100%;border:1px solid var(--pmd-border);border-radius:10px;background:var(--pmd-surface);color:var(--pmd-text);padding:8px;text-align:left;cursor:default}
.pmd-mapping-row .pmd-alias-editor{min-height:0;padding:4px;background:var(--pmd-bg)}
.pmd-mapping-input{min-width:0;width:100%;box-sizing:border-box;border:1px solid var(--pmd-border);border-radius:8px;background:var(--pmd-bg);color:var(--pmd-text);padding:7px 9px;font:12px inherit}
.pmd-mapping-actions{position:relative;display:flex;align-items:center;justify-content:flex-end;min-width:32px;width:32px;border:0!important;background:transparent!important;padding:0!important;overflow:visible!important}
.pmd-mapping-actions .pmd-profile-menu-wrap{display:flex;margin-left:0}
.pmd-mapping-actions .pmd-profile-menu[data-drop=up]{top:auto;bottom:34px}
.pmd-company-search-results{min-height:0;overflow:auto;padding:10px}
.pmd-modal:has(.pmd-company-search-dialog){position:fixed;z-index:10000}
.pmd-dialog:has(.pmd-company-search-dialog){width:min(720px,100%);max-height:85vh}
.pmd-company-query{display:flex;gap:8px;margin:12px 0}
.pmd-company-query .pmd-input{min-width:0;flex:1}
.pmd-company-search-dialog .pmd-company-search-results{padding:0}
.pmd-company-search-dialog .pmd-input:focus{border-color:var(--pmd-muted);outline:2px solid color-mix(in srgb,var(--pmd-muted) 25%,transparent)}
.pmd-company-search-dialog .pmd-button:focus-visible,.pmd-company-search-dialog .pmd-icon-button:focus-visible{box-shadow:0 0 0 2px var(--pmd-muted),0 0 0 4px var(--pmd-bg)}
.pmd-company-search-dialog .pmd-company-result-link{color:var(--pmd-text)}
.pmd-company-search-dialog .pmd-company-validate{color:#fff}
.pmd-dialog:has(.pmd-document-dialog){display:flex;width:min(1152px,100%);height:min(85vh,900px);max-height:85vh;box-sizing:border-box;overflow:hidden;padding:0;background:transparent;border:0;box-shadow:none}
.pmd-document-dialog{display:flex;height:100%;width:100%;box-sizing:border-box;max-height:100%;flex-direction:column;overflow:hidden;border:1px solid var(--pmd-border);border-radius:16px;background:var(--pmd-bg);color:var(--pmd-text);box-shadow:0 18px 50px rgb(15 23 42 / .16)}
.pmd-sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;padding:0}
.pmd-document-dialog-body{display:flex;min-height:0;flex:1}
.pmd-document-preview-pane{display:flex;min-width:0;flex:1;flex-direction:column;border-right:1px solid var(--pmd-border)}
.pmd-document-preview-header,.pmd-document-form-header{display:flex;min-height:48px;flex-shrink:0;align-items:center;gap:8px;border-bottom:1px solid var(--pmd-border);padding:12px 16px}
.pmd-document-file-icon{color:var(--pmd-muted)}
.pmd-document-file-name{min-width:0;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;color:var(--pmd-ink)}
.pmd-document-preview{min-height:0;flex:1;overflow:auto;background:color-mix(in srgb,var(--pmd-soft) 45%,transparent);padding:16px 24px}
.pmd-document-preview pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.65 var(--piecemaker-font-ui,Inter,ui-sans-serif,system-ui,sans-serif)}
.pmd-selection-menu{position:fixed;z-index:30;min-width:156px;border:1px solid var(--pmd-glass-border);border-radius:12px;background:var(--pmd-bg);padding:4px;box-shadow:0 12px 32px rgb(15 23 42 / .12)}
.pmd-selection-menu button{display:flex;width:100%;align-items:center;gap:8px;border:0;border-radius:8px;background:transparent;color:var(--pmd-text);padding:8px 10px;font:inherit;font-size:12px;text-align:left;cursor:pointer}
.pmd-selection-menu button:hover{background:var(--pmd-soft)}
.pmd-selection-menu i{width:10px;height:10px;flex-shrink:0;border-radius:999px}
.pmd-selection-menu [data-selection-category=client] i{background:var(--pmd-client)}
.pmd-selection-menu [data-selection-category=adverse] i{background:var(--pmd-adverse)}
.pmd-selection-menu [data-selection-category=tiers] i{background:var(--pmd-tiers)}
.pmd-selection-menu [data-selection-category=date] i{background:var(--pmd-date)}
.pmd-selection-menu [data-selection-category=premise] i{background:var(--pmd-premise)}
.pmd-selection-menu [data-selection-cite]{border-top:1px solid var(--pmd-border);border-radius:0 0 8px 8px;margin-top:4px}
.pmd-document-muted{margin:0;color:var(--pmd-muted);font-size:12px}
.pmd-selection-message{margin-top:10px}
.pmd-document-preview mark{border-radius:3px;padding:0 2px;color:inherit}
.pmd-highlight-client{background:color-mix(in srgb,var(--pmd-client) 45%,transparent)}
.pmd-highlight-adverse{background:color-mix(in srgb,var(--pmd-adverse) 45%,transparent)}
.pmd-highlight-tiers{background:color-mix(in srgb,var(--pmd-tiers) 45%,transparent)}
.pmd-highlight-date{background:color-mix(in srgb,var(--pmd-date) 50%,transparent)}
.pmd-highlight-premise{background:color-mix(in srgb,var(--pmd-premise) 50%,transparent)}
.pmd-document-form{display:flex;width:380px;flex-shrink:0;flex-direction:column}
.pmd-document-form-header h3{margin:0;font-size:13px;font-weight:600;color:var(--pmd-ink)}
.pmd-document-form-body{min-height:0;flex:1;overflow:auto;padding:16px}
.pmd-document-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.pmd-document-grid label,.pmd-document-form-section>span{display:grid;gap:5px;color:var(--pmd-muted);font-size:11px;font-weight:600}
.pmd-document-grid .pmd-document-wide{grid-column:1/-1}
.pmd-document-form-section{margin-top:18px}
.pmd-document-entities{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;border:1px solid var(--pmd-border);border-radius:10px;padding:8px}
.pmd-document-entity{display:inline-flex;height:28px;align-items:center;gap:4px;border-radius:999px;background:var(--pmd-soft);color:var(--pmd-ink);padding:0 4px 0 12px;font:500 12px inherit}
.pmd-document-entity-remove{display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center;border:0;border-radius:999px;background:transparent;color:var(--pmd-muted);cursor:pointer;font-size:14px;line-height:1}
.pmd-document-entity-remove:hover{background:var(--pmd-border);color:var(--pmd-ink)}
.pmd-document-entity-add{margin-top:8px;width:100%}
.pmd-document-cited{display:flex;min-width:0;flex-wrap:wrap;align-items:flex-start;gap:4px 8px}
.pmd-document-cited[data-citations]{flex-basis:100%}
.pmd-citations{display:grid;width:100%;gap:4px;margin:0;padding:0;list-style:none}
.pmd-citation{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:6px;border-left:2px solid var(--pmd-border);padding:1px 0 1px 8px;color:var(--pmd-muted);font-size:11px}
.pmd-citation-text{display:-webkit-box;grid-column:1;overflow:hidden;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2;cursor:pointer}
.pmd-citation-text[data-expanded=true]{-webkit-line-clamp:unset}
.pmd-citation-source{grid-column:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;opacity:.8}
.pmd-citation .pmd-document-entity-remove{grid-column:2;grid-row:1/3;align-self:center}
.pmd-confirm-choices{display:grid;gap:8px}
.pmd-confirm-choice{display:grid;gap:3px;border:1px solid var(--pmd-border);border-radius:10px;background:var(--pmd-surface);color:var(--pmd-text);padding:10px 12px;font:inherit;text-align:left;cursor:pointer}
.pmd-confirm-choice:hover{background:var(--pmd-soft)}
.pmd-confirm-choice strong{font-size:13px;font-weight:600}
.pmd-confirm-choice small{color:var(--pmd-muted);font-size:11px}
.pmd-entity-choice-list{display:grid;max-height:320px;gap:4px;overflow:auto}
.pmd-entity-choice-list .pmd-confirm-choice{grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:8px 12px}
.pmd-entity-choice-list .pmd-confirm-choice small{white-space:nowrap}
.pmd-document-section-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pmd-document-field-row{display:flex;align-items:center;gap:8px;margin-top:8px}
.pmd-document-field-row .pmd-input:first-child{width:33%}
.pmd-document-field-row .pmd-input:nth-child(2){flex:1}
.pmd-document-form-actions{display:flex;flex-shrink:0;justify-content:flex-end;gap:8px;border-top:1px solid var(--pmd-border);padding:12px 16px}
.pmd-document-dialog .pmd-button{height:34px;padding:0 12px;font-size:12px}
.pmd-document-dialog .pmd-input,.pmd-document-dialog .pmd-select{height:36px;padding:7px 9px;font-size:12px}
@media(max-width:760px){
  .pmd-content{padding:14px}
  .pmd-header{display:grid;width:100%;min-width:0;box-sizing:border-box;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:8px 10px}
  .pmd-tabs{grid-column:1 / -1;min-width:0;max-width:100%;overflow-x:auto}
  .pmd-scan-status{grid-column:2;grid-row:2;margin-left:0}
  .pmd-scan-progress{min-width:80px}
  .pmd-party-layout{display:grid;grid-template-columns:minmax(0,1fr) 40px;overflow:visible}
  .pmd-party-columns{grid-template-columns:1fr;overflow:visible}
  .pmd-document-dialog{height:100%;max-height:100%;border-radius:0}
  .pmd-document-dialog-body{flex-direction:column}
  .pmd-document-preview-pane{min-height:240px;border-right:0;border-bottom:1px solid var(--pmd-border)}
  .pmd-document-form{width:auto;min-height:280px}
  .pmd-document-grid{grid-template-columns:1fr}
}

@media(max-width:1024px){
  .pmd-party-layout{position:relative;grid-template-columns:minmax(0,1fr) 40px;gap:12px}
  .pmd-tiers-column[data-collapsed=false]{position:absolute;z-index:5;top:0;right:0;bottom:0;left:0;width:auto;box-shadow:0 12px 32px rgb(0 0 0 / 18%)}
}
@container pmd-general (max-width:560px){.pmd-party-layout{grid-template-columns:minmax(0,1fr) 40px;gap:12px}.pmd-party-columns{grid-template-columns:1fr;gap:18px}}
.pmd-root{min-width:0;overflow-x:hidden}
.pmd-header{min-width:0;flex-shrink:0;overflow-x:auto;scrollbar-width:none}
.pmd-header>*{flex-shrink:0}

.pmd-dialog:has([data-settings-pane]){width:min(860px,100%)}
.pmd-settings-tabs{display:flex;gap:6px;padding:12px 0 20px;flex-wrap:wrap}
.pmd-settings-tabs .pmd-button{border-radius:999px;color:var(--pmd-muted)}
.pmd-settings-tabs [aria-selected="true"]{background:var(--pmd-soft);color:var(--pmd-text)}
.pmd-settings-pane{width:100%}
.pmd-document-type-row{display:grid;grid-template-columns:24px minmax(100px,1fr) minmax(100px,160px) 24px;gap:10px;align-items:center}
.pmd-type-preview svg{width:20px;height:20px;display:block;color:var(--pmd-muted)}
.pmd-tree-labels{display:grid;grid-template-columns:minmax(120px,1fr) minmax(120px,2fr) minmax(100px,1fr) 96px;gap:8px;color:var(--pmd-muted);font-size:12px}
.pmd-tree-row{grid-template-columns:minmax(120px,1fr) minmax(120px,2fr) minmax(100px,1fr) 24px 24px 24px}
@media(max-width:600px){.pmd-tree-labels{display:none}.pmd-tree-row{grid-template-columns:minmax(90px,1fr) minmax(80px,1fr) 24px 24px 24px}.pmd-tree-row [data-tree-type]{grid-column:1/3;grid-row:2}}
[data-ide-dossier="parties"] .pmd-content{padding:10px}
[data-ide-dossier="parties"] .pmd-modal{padding:6px}
[data-ide-dossier="parties"] .pmd-dialog{padding:10px;max-height:100%}
[data-ide-dossier="parties"] .pmd-party-picker-options{grid-template-columns:1fr}
[data-ide-dossier="parties"] :is(.pmd-profile-section-heading,.pmd-form-actions){flex-wrap:wrap}
[data-ide-dossier="parties"] .pmd-profile-card{cursor:grab;overflow-wrap:anywhere}
[data-ide-dossier="parties"] .pmd-general{height:auto;min-height:100%}
[data-ide-dossier="parties"] .pmd-party-layout,[data-ide-dossier="parties"] .pmd-party-columns{display:flex;flex-direction:column;gap:12px;overflow:visible}
[data-ide-dossier="parties"] .pmd-tiers-column{position:static;width:100%;max-height:none;box-shadow:none}
[data-ide-dossier="parties"] .pmd-tiers-column .pmd-tiers-toggle{height:auto;flex-direction:row}
[data-ide-dossier="parties"] .pmd-tiers-column .pmd-tiers-label{display:block}
`;
