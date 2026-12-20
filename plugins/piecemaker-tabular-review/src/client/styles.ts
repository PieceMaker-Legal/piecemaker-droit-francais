export const PLUGIN_STYLES = `
.ptr-root{
  --ptr-bg:hsl(var(--background));
  --ptr-surface:hsl(var(--card));
  --ptr-soft:hsl(var(--muted));
  --ptr-border:hsl(var(--border));
  --ptr-text:hsl(var(--foreground));
  --ptr-muted:hsl(var(--muted-foreground));
  --ptr-accent:var(--piecemaker-blue,rgb(0 136 255));
  --ptr-danger:#dc2626;
  --ptr-warning:#b45309;
  --ptr-glass-bg:var(--liquid-glass-background-subtle,rgb(255 255 255 / .78));
  --ptr-glass-border:var(--liquid-glass-border-subtle,rgb(229 231 235 / .9));
  --ptr-glass-shadow:var(--liquid-glass-shadow-subtle,0 1px 2px rgb(15 23 42 / .05));
  position:relative;height:100%;display:flex;flex-direction:column;overflow:hidden;
  background:var(--ptr-bg);color:var(--ptr-text);
  font:13px/1.45 var(--piecemaker-font-ui,Inter,ui-sans-serif,system-ui,sans-serif);
}
.ptr-root[data-theme=dark]{--ptr-glass-bg:var(--liquid-glass-background-subtle,rgb(24 28 36 / .72));--ptr-glass-border:var(--liquid-glass-border-subtle,rgb(255 255 255 / .08));--ptr-danger:#f87171;--ptr-warning:#fbbf24}
.ptr-root *{box-sizing:border-box}
.ptr-embedded [data-back],.ptr-embedded [data-home]{display:none}
.ptr-row-extra{vertical-align:top;min-width:140px}
.ptr-chronology-caption{caption-side:top;text-align:left;padding:6px 8px;font-size:12px;color:var(--ptr-muted,inherit)}
.ptr-root [hidden]{display:none !important}
.ptr-header{display:flex;align-items:center;gap:10px;padding:8px 14px;border-bottom:1px solid var(--ptr-border);flex-shrink:0}
.ptr-spacer{flex:1}
.ptr-main{flex:1;min-height:0;overflow:auto}
.ptr-page{padding:12px 14px;display:flex;flex-direction:column;gap:10px;min-height:100%}
.ptr-button{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;height:1.75rem;padding:0 .75rem;border:1px solid var(--ptr-glass-border);border-radius:9999px;background:var(--ptr-glass-bg);box-shadow:var(--ptr-glass-shadow);color:var(--ptr-text);font:500 12px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
.ptr-button:hover{filter:brightness(.97)}
.ptr-button:disabled{opacity:.45;cursor:not-allowed}
.ptr-button-primary{background:rgb(3 7 18 / 88%);border-color:transparent;color:#fff;box-shadow:none}
.ptr-root[data-theme=dark] .ptr-button-primary{background:#f9fafb;color:#111827}
.ptr-button-danger{color:var(--ptr-danger)}
.ptr-icon-button{display:inline-flex;align-items:center;justify-content:center;width:1.5rem;height:1.5rem;padding:0;border:0;border-radius:6px;background:transparent;color:var(--ptr-muted);cursor:pointer;font-size:16px;line-height:1}
.ptr-icon-button:hover{background:var(--ptr-soft);color:var(--ptr-text)}
.ptr-button:focus-visible,.ptr-icon-button:focus-visible,.ptr-input:focus-visible,.ptr-select:focus-visible,.ptr-textarea:focus-visible{outline:none;box-shadow:0 0 0 2px rgb(0 136 255 / 40%)}
.ptr-input,.ptr-select,.ptr-textarea{width:100%;min-width:0;border:1px solid var(--ptr-border);border-radius:8px;background:var(--ptr-surface);color:var(--ptr-text);font:13px inherit;font-family:inherit;padding:5px 8px}
.ptr-textarea{resize:vertical;min-height:52px}
.ptr-root .ptr-input::placeholder,.ptr-root .ptr-textarea::placeholder{color:var(--ptr-muted);opacity:.6;font-style:italic}
.ptr-root .ptr-invalid{border-color:var(--ptr-danger)}
.ptr-root .ptr-invalid::placeholder{color:var(--ptr-danger);opacity:1;font-style:normal}
.ptr-field{display:flex;flex-direction:column;gap:3px;min-width:0}
.ptr-label{font-size:11px;font-weight:600;color:var(--ptr-muted);text-transform:uppercase;letter-spacing:.03em}
.ptr-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.ptr-panels{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;flex:1;min-height:280px}
@media (max-width:900px){.ptr-grid{grid-template-columns:1fr}.ptr-panels{grid-template-columns:1fr}}
.ptr-panel{display:flex;flex-direction:column;min-height:0;border:1px solid var(--ptr-border);border-radius:10px;background:var(--ptr-surface);overflow:hidden}
.ptr-panel-header{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--ptr-border);font-weight:600;font-size:12px}
.ptr-panel-body{flex:1;min-height:0;overflow:auto;max-height:52vh}
.ptr-muted{color:var(--ptr-muted)}
.ptr-small{font-size:11px}
.ptr-doc-group{padding:4px 10px 2px;font-size:11px;font-weight:600;color:var(--ptr-muted);position:sticky;top:0;background:var(--ptr-surface);z-index:1}
.ptr-doc{display:flex;align-items:center;gap:8px;padding:3px 10px;cursor:pointer}
.ptr-doc:hover,.ptr-list-row:hover{background:var(--ptr-soft)}
.ptr-doc span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ptr-row-item{display:flex;align-items:flex-start;gap:8px;padding:5px 10px;border-bottom:1px solid var(--ptr-border)}
.ptr-row-item:last-child{border-bottom:0}
.ptr-row-item .ptr-input{height:1.6rem;padding:2px 6px}
.ptr-row-docs{font-size:11px;color:var(--ptr-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ptr-group-badge{flex-shrink:0;font-size:10px;font-weight:600;padding:1px 6px;border-radius:9999px;background:var(--ptr-soft);color:var(--ptr-muted)}
.ptr-footer-bar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;padding-top:4px}
.ptr-launch{display:flex;flex-direction:column;height:100%;min-height:0}
.ptr-launch-body{flex:1;min-height:0;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.ptr-launch-bar{flex-shrink:0;display:flex;flex-direction:column;gap:8px;padding:10px 14px;border-top:1px solid var(--ptr-glass-border);background:var(--ptr-glass-bg);box-shadow:var(--ptr-glass-shadow);backdrop-filter:blur(20px)}
.ptr-launch-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.ptr-bar-field{display:inline-flex;align-items:center;gap:6px;min-width:0}
.ptr-bar-label{font-size:12px;color:var(--ptr-muted);white-space:nowrap}
.ptr-launch-bar .ptr-select{width:auto;height:2rem;padding:0 .75rem;border-radius:9999px;font-size:12px}
.ptr-launch-bar [data-choice-menu=provider]{width:6.5rem}
.ptr-launch-bar [data-choice-menu=model]{width:15rem}
.ptr-launch-bar [data-concurrency]{width:4.5rem}
.ptr-launch-bar .ptr-button{height:2rem;padding:0 1rem;font-size:.875rem}
.ptr-filename{min-width:0;max-width:26rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:900px){.ptr-launch-bar .ptr-filename{display:none}}
.ptr-warning{padding:6px 10px;border-radius:8px;background:rgb(245 158 11 / 12%);color:var(--ptr-warning);font-size:12px}
.ptr-error-box{padding:6px 10px;border-radius:8px;background:rgb(220 38 38 / 10%);color:var(--ptr-danger);font-size:12px}
.ptr-empty{padding:18px;text-align:center;color:var(--ptr-muted)}
.ptr-list{border:1px solid var(--ptr-border);border-radius:10px;background:var(--ptr-surface);overflow:hidden}
.ptr-list-row{display:flex;align-items:center;gap:8px;min-height:30px;padding:2px 10px 2px 4px;border-bottom:1px solid var(--ptr-border);cursor:pointer}
.ptr-list-row:last-child{border-bottom:0}
.ptr-list-row strong{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40%}
.ptr-list-row .ptr-ellipsis{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ptr-chip{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:1px 8px;border-radius:9999px;background:var(--ptr-soft);color:var(--ptr-muted);white-space:nowrap}
.ptr-chip-running{color:var(--ptr-accent)}
.ptr-chip-partial,.ptr-chip-interrupted{color:var(--ptr-warning)}
.ptr-chip-cancelled{color:var(--ptr-danger)}
.ptr-chip-done{color:#15803d}
.ptr-table-wrap{flex:1;min-height:0;overflow:auto;isolation:isolate;border:1px solid var(--ptr-border);border-radius:10px;background:var(--ptr-surface)}
.ptr-table{border-collapse:separate;border-spacing:0;min-width:100%;table-layout:fixed}
.ptr-table th,.ptr-table td{border-right:1px solid var(--ptr-border);border-bottom:1px solid var(--ptr-border);padding:6px 8px;vertical-align:top;text-align:left;width:260px;min-width:220px;max-width:340px}
.ptr-table th{position:sticky;top:0;z-index:2;background:var(--ptr-soft);font-size:12px;font-weight:600}
.ptr-table th:first-child,.ptr-table td:first-child{position:sticky;left:0;z-index:1;background:var(--ptr-surface);width:min(var(--ptr-label-width,220px),70cqw);min-width:min(var(--ptr-label-width,180px),70cqw);max-width:min(var(--ptr-label-width,340px),70cqw)}
.ptr-table th:first-child{z-index:3;background:var(--ptr-soft)}
.ptr-resize{position:absolute;top:0;right:0;bottom:0;width:8px;cursor:col-resize;touch-action:none}
.ptr-resize:hover,.ptr-resize:focus-visible,.ptr-resize:active{background:var(--ptr-accent);outline:0}
.ptr-th{display:flex;align-items:flex-start;gap:4px}
.ptr-th-stack{display:flex;flex-direction:column;gap:4px;min-width:0}
.ptr-th-title{height:1.75rem;padding:0 6px;font-size:12px;font-weight:600}
.ptr-th-input{flex:1;min-width:0;min-height:2.5rem;font-size:12px;font-weight:600;padding:4px 6px}
.ptr-th .ptr-icon-button{margin-left:auto;flex-shrink:0;width:1.25rem;height:1.25rem;font-size:10px}
.ptr-table td.ptr-cell{cursor:pointer}
.ptr-table td.ptr-cell:hover{background:var(--ptr-soft)}
.ptr-table td.ptr-cell[aria-selected=true]{box-shadow:inset 0 0 0 2px var(--ptr-accent)}
.ptr-cell-content{display:flex;gap:6px;max-height:9.5em;overflow:hidden}
.ptr-cell-content .ptr-md{min-width:0}
.ptr-cites{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;padding-left:16px}
.ptr-cite{font-size:11px;line-height:1.4;padding:0 4px;border-radius:4px;border:1px solid var(--ptr-border);color:var(--ptr-accent);text-decoration:none;background:var(--ptr-surface)}
.ptr-cite:hover{background:var(--ptr-soft)}
.ptr-cite-ko{color:#b45309;border-color:#f59e0b}
.ptr-citation-list{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
.ptr-citation-quote{font-style:italic;color:inherit}
blockquote.ptr-citation-quote{margin:8px 0;padding-left:8px;border-left:3px solid #f59e0b}
.ptr-source-text{margin-top:8px;white-space:pre-wrap;word-break:break-word;font-family:var(--piecemaker-font-ui,Inter,ui-sans-serif,sans-serif);font-size:13px;line-height:1.55;max-height:60vh;overflow:auto;border:1px solid var(--ptr-border);border-radius:8px;padding:10px 12px}
.ptr-source-text mark{background:#fde68a;color:#111827;border-radius:2px}
.ptr-md p{margin:0 0 3px}
.ptr-md ul{margin:0 0 3px;padding-left:16px}
.ptr-md code{font-size:12px}
.ptr-flag{display:inline-block;flex-shrink:0;width:9px;height:9px;margin-top:4px;border-radius:9999px}
.ptr-row-label{font-weight:600;word-break:break-word}
.ptr-row-status{margin-top:3px;font-size:11px;color:var(--ptr-muted);word-break:break-word}
.ptr-row-status.ptr-status-error{color:var(--ptr-danger)}
.ptr-spinner{display:inline-block;width:10px;height:10px;border:2px solid currentColor;border-right-color:transparent;border-radius:9999px;animation:ptr-spin .8s linear infinite;vertical-align:-1px}
@keyframes ptr-spin{to{transform:rotate(360deg)}}
.ptr-progress{height:4px;border-radius:9999px;background:var(--ptr-soft);overflow:hidden;min-width:120px}
.ptr-progress>div{height:100%;background:var(--ptr-accent);transition:width .4s}
.ptr-review{display:flex;flex-direction:column;gap:8px;height:100%;padding:10px 14px}
.ptr-review-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ptr-review-title{font-size:15px;font-weight:600}
.ptr-review-bar{flex-shrink:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 -14px -10px;padding:10px 14px;border-top:1px solid var(--ptr-glass-border);background:var(--ptr-glass-bg);box-shadow:var(--ptr-glass-shadow);backdrop-filter:blur(20px)}
.ptr-review-bar{flex-direction:column;align-items:stretch}
.ptr-review-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.ptr-review-bar .ptr-warning{flex-basis:100%}
.ptr-search-summary{display:flex;align-items:center;gap:8px}
.ptr-search-fields{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.ptr-review-bar input[type=date]{height:2rem;width:auto;padding:0 .75rem;border-radius:9999px;font-size:12px}
.ptr-source-chips{display:flex;flex-wrap:wrap;gap:6px}
.ptr-source-chips label{display:inline-flex;align-items:center;gap:4px;height:2rem;padding:0 .75rem;border:1px solid var(--ptr-glass-border);border-radius:9999px;background:var(--ptr-glass-bg);font-size:12px;cursor:pointer}
.ptr-review-bar .ptr-select{width:auto;height:2rem;padding:0 .75rem;border-radius:9999px;font-size:12px}
.ptr-review-bar [data-choice-menu=provider]{width:6.5rem}
.ptr-review-bar [data-choice-menu=model]{width:11rem}
.ptr-review-bar .ptr-button{height:2rem;padding:0 .75rem;font-size:12px}
.ptr-menu{position:relative}
.ptr-menu>summary{list-style:none;cursor:pointer}
.ptr-menu>summary::-webkit-details-marker{display:none}
.ptr-menu-list{position:absolute;right:0;top:calc(100% + 4px);z-index:5;display:flex;flex-direction:column;gap:2px;min-width:11rem;padding:4px;border:1px solid var(--ptr-glass-border);border-radius:10px;background:var(--ptr-surface);box-shadow:var(--ptr-glass-shadow)}
.ptr-menu-item{height:2rem;padding:0 .75rem;border:0;border-radius:8px;background:none;color:var(--ptr-text);font:inherit;font-size:12px;text-align:left;cursor:pointer}
.ptr-menu-item:hover{background:var(--ptr-soft)}
.ptr-choice-menu{display:inline-block;min-width:0}
.ptr-choice-trigger{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:2rem;padding:0 .75rem;border:1px solid var(--ptr-glass-border);border-radius:9999px;background:var(--ptr-glass-bg);box-shadow:var(--ptr-glass-shadow);color:var(--ptr-text);font-family:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}
.ptr-choice-trigger:hover,.ptr-choice-menu[open] .ptr-choice-trigger{background:var(--ptr-soft)}
.ptr-choice-trigger[aria-disabled=true]{opacity:.45;cursor:not-allowed}
.ptr-choice-menu[data-choice-disabled=true]>summary{pointer-events:none}
.ptr-choice-chevron{color:var(--ptr-muted);font-size:10px}
.ptr-choice-menu .ptr-menu-list{right:auto;left:0;top:auto;bottom:calc(100% + 4px);min-width:max(100%,12rem);max-width:min(22rem,calc(100vw - 32px));max-height:min(50vh,320px);overflow:auto}
.ptr-choice-menu[data-choice-menu=model] .ptr-menu-list{right:0;left:auto;min-width:max(100%,16rem)}
.ptr-choice-menu .ptr-menu-item{height:auto;min-height:2rem;padding:.45rem .75rem;white-space:normal;overflow-wrap:anywhere}
.ptr-choice-menu .ptr-menu-item.ptr-choice-selected{background:var(--ptr-soft);font-weight:600}
.ptr-review-body{flex:1;min-height:0;display:flex;gap:8px}
.ptr-detail{width:340px;flex-shrink:0;overflow:auto;border:1px solid var(--ptr-border);border-radius:10px;background:var(--ptr-surface);padding:10px 12px;display:flex;flex-direction:column;gap:8px}
@media (max-width:900px){.ptr-review-body{flex-direction:column}.ptr-detail{width:auto;max-height:40vh}}
.ptr-detail h3{margin:0;font-size:13px}
.ptr-overlay{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:16px;background:rgb(0 0 0 / 35%)}
.ptr-modal{width:min(480px,100%);max-height:calc(100% - 16px);display:flex;flex-direction:column;border:1px solid var(--ptr-border);border-radius:14px;background:var(--ptr-surface);box-shadow:0 20px 50px rgb(0 0 0 / 25%)}
.ptr-modal-wide{width:min(820px,100%)}
.ptr-modal-header{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--ptr-border)}
.ptr-modal-header h2{margin:0;font-size:14px}
.ptr-modal-body{padding:12px 14px;overflow:auto;display:flex;flex-direction:column;gap:10px}
.ptr-modal-body p{margin:0}
.ptr-modal-footer{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding:10px 14px;border-top:1px solid var(--ptr-border)}
.ptr-template-modal{height:min(840px,100%);max-height:100%}
.ptr-template-modal .ptr-modal-header{padding:10px 16px;flex-shrink:0}
.ptr-template-modal .ptr-modal-header h2{font-size:16px}
.ptr-template-modal .ptr-modal-body{flex:1;min-height:0;padding:12px 16px;gap:10px}
.ptr-template-modal .ptr-modal-footer{padding:10px 16px;flex-shrink:0}
.ptr-template-modal .ptr-field{gap:4px}
.ptr-template-modal .ptr-input,.ptr-template-modal .ptr-select{min-height:32px;padding:5px 8px}
.ptr-template-modal .ptr-textarea{padding:6px 8px}
.ptr-template-modal [data-template-description]{min-height:48px}
.ptr-template-modal .ptr-button{height:28px}
.ptr-template-workspace{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;flex:1;min-height:300px}
.ptr-template-questions{display:flex;flex-direction:column;gap:8px;min-height:0}
.ptr-template-list-header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ptr-template-list-header .ptr-button{height:30px;padding:0 10px;font-size:11px}
.ptr-template-list{display:flex;flex-direction:column;flex:1;min-height:0;border:1px solid var(--ptr-border);border-radius:12px;overflow:hidden;background:var(--ptr-surface)}
.ptr-template-columns,.ptr-template-row{display:grid;grid-template-columns:32px minmax(0,1fr) 94px;gap:10px;align-items:center;padding:6px 10px}
.ptr-template-columns{font-size:12px;font-weight:600;color:var(--ptr-muted);background:var(--ptr-soft);border-bottom:1px solid var(--ptr-border)}
.ptr-template-rows{flex:1;min-height:0;overflow:auto}
.ptr-template-row{width:100%;min-height:36px;border:0;border-bottom:1px solid var(--ptr-border);background:transparent;color:var(--ptr-text);font:inherit;text-align:left;cursor:pointer}
.ptr-template-row:hover{background:var(--ptr-soft)}
.ptr-template-row[aria-selected=true]{background:var(--ptr-soft);font-weight:600;box-shadow:inset 3px 0 0 var(--ptr-accent)}
.ptr-template-row:focus-visible{outline:2px solid var(--ptr-accent);outline-offset:-2px}
.ptr-template-row .ptr-chip{justify-self:start;max-width:100%}
.ptr-template-number{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;color:var(--ptr-muted);font-variant-numeric:tabular-nums}
.ptr-template-row[aria-selected=true] .ptr-template-number{background:var(--ptr-soft);color:var(--ptr-accent)}
.ptr-template-name{overflow-wrap:anywhere}
.ptr-template-list-footer{display:flex;align-items:center;gap:4px;padding:6px 10px;border-top:1px solid var(--ptr-border);font-size:11px;color:var(--ptr-muted)}
.ptr-template-modal .ptr-icon-button:disabled{opacity:.35;cursor:not-allowed}
.ptr-template-detail{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto;border:1px solid var(--ptr-border);border-radius:12px;padding:12px;background:var(--ptr-surface)}
.ptr-template-detail > *{flex-shrink:0}
.ptr-template-field-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ptr-template-detail [data-field=prompt]{min-height:96px}
@media (max-width:600px){.ptr-template-modal .ptr-modal-header,.ptr-template-modal .ptr-modal-body,.ptr-template-modal .ptr-modal-footer{padding:10px}.ptr-template-workspace{grid-template-columns:1fr;flex:none;min-height:0;gap:14px}.ptr-template-list{min-height:170px}.ptr-template-rows{max-height:220px;flex:none}.ptr-template-detail{overflow:visible;gap:10px;padding:12px}.ptr-template-modal .ptr-modal-footer{gap:6px}.ptr-template-modal .ptr-modal-footer .ptr-button{padding:0 10px}}
.ptr-question{display:grid;grid-template-columns:minmax(0,1fr) 130px 160px auto;gap:6px;padding:8px;border:1px solid var(--ptr-border);border-radius:10px}
.ptr-question .ptr-textarea,.ptr-question [data-tags-field]{grid-column:1 / -1}
.ptr-question-actions{display:flex;gap:2px}
.ptr-toast{position:absolute;right:14px;bottom:14px;z-index:60;max-width:420px;padding:8px 12px;border-radius:10px;background:rgb(3 7 18 / 90%);color:#fff;font-size:12px;box-shadow:0 8px 24px rgb(0 0 0 / 20%)}
.ptr-toast-error{background:#b91c1c}
.ptr-summary-list{margin:0;padding-left:18px}
.ptr-search-body{padding:10px;display:flex;flex-direction:column;gap:10px}
.ptr-search-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px}
.ptr-choice-row{display:flex;flex-wrap:wrap;gap:6px 12px}
.ptr-check{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;min-width:0}
.ptr-check input{margin:0;flex-shrink:0}
.ptr-pill{display:inline-flex;align-items:center;gap:6px;height:1.75rem;padding:0 .7rem;border:1px solid var(--ptr-border);border-radius:9999px;cursor:pointer;font-size:12px;user-select:none}
.ptr-pill:has(input:checked){border-color:var(--ptr-accent);box-shadow:inset 0 0 0 1px var(--ptr-accent)}
.ptr-pill input{margin:0}
.ptr-source-filters{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}
.ptr-source-filters:empty{display:none}
.ptr-fieldset{margin:0;min-width:0;border:1px solid var(--ptr-border);border-radius:10px;padding:6px 10px 10px;display:flex;flex-direction:column;gap:6px}
.ptr-fieldset legend{padding:0 4px;font-weight:600;font-size:12px}
.ptr-multi{border:1px solid var(--ptr-border);border-radius:8px;background:var(--ptr-surface)}
.ptr-multi summary{cursor:pointer;padding:4px 8px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ptr-multi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:3px 10px;max-height:190px;overflow:auto;padding:4px 8px 8px}
.ptr-multi-open{padding:0;max-height:none}
.ptr-status{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--ptr-border);border-radius:10px;background:var(--ptr-surface)}
.ptr-status-error{color:var(--ptr-danger)}
.ptr-panel-bottom{border-top:1px solid var(--ptr-border);border-bottom:0}
.ptr-pager{display:inline-flex;align-items:center;gap:4px;font-weight:500}
.ptr-pager .ptr-icon-button:disabled{opacity:.35;cursor:default}
.ptr-decision{display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-bottom:1px solid var(--ptr-border);contain:content}
.ptr-decision:last-child{border-bottom:0}
.ptr-decision-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 8px}
.ptr-rank{min-width:2em;color:var(--ptr-muted);font-size:11px;font-variant-numeric:tabular-nums}
.ptr-decision-title{flex:1 1 320px;min-width:0;font-weight:600;color:var(--ptr-text);text-decoration:none}
.ptr-decision-title:hover{text-decoration:underline}
.ptr-chip-important{color:var(--ptr-accent);font-weight:600}
.ptr-chip-category{color:var(--ptr-accent);background:rgb(0 136 255 / 10%);font-weight:600}
.ptr-titrage{font-size:11px;color:var(--ptr-muted);letter-spacing:.01em}
.ptr-analysis{white-space:pre-line;word-break:break-word}
.ptr-clamp{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.ptr-clamp-2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ptr-decision-actions{display:flex;flex-wrap:wrap;gap:14px}
.ptr-link-button{border:0;background:none;padding:0;color:var(--ptr-accent);font:inherit;font-size:12px;cursor:pointer}
.ptr-link-button:hover{text-decoration:underline}
.ptr-decision-text{white-space:pre-wrap;word-break:break-word;max-height:60vh;overflow:auto;padding:8px 10px;border:1px solid var(--ptr-border);border-radius:8px;background:var(--ptr-bg);font-size:12.5px;line-height:1.55}
.ptr-decision-text .ptr-label{margin-bottom:6px}
.ptr-page-title{margin:0;font-size:18px;font-weight:600}
.ptr-label-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.ptr-link{color:var(--ptr-text);font-weight:700;text-decoration:none}
.ptr-history-wrap{flex:none}
.ptr-history-table th,.ptr-history-table td{width:auto;min-width:0;max-width:none;vertical-align:middle}
.ptr-history-table th:first-child,.ptr-history-table td:first-child{width:min(var(--ptr-label-width,40%),70cqw);min-width:min(var(--ptr-label-width,220px),70cqw);max-width:var(--ptr-label-width,none)}
.ptr-history-row{cursor:pointer}
.ptr-history-row:hover td{background:var(--ptr-soft)}
.ptr-th-sortable{display:flex;align-items:flex-start;gap:4px;min-width:0}
.ptr-th-sortable>:first-child{flex:1;min-width:0}
.ptr-sort{flex-shrink:0;width:1.4rem;height:1.4rem;border:0;border-radius:6px;background:transparent;color:var(--ptr-muted);cursor:pointer;font-size:12px;opacity:.6}
.ptr-sort:hover,.ptr-sort-active{opacity:1;color:var(--ptr-text);background:var(--ptr-soft)}
.ptr-launch .ptr-table-wrap{flex:1;min-height:200px}
.ptr-drawer-backdrop{position:absolute;inset:0;z-index:40;background:rgb(0 0 0 / 25%);display:flex;justify-content:flex-end}
.ptr-drawer{width:min(520px,100%);height:100%;display:flex;flex-direction:column;background:var(--ptr-surface);border-left:1px solid var(--ptr-border);box-shadow:-12px 0 40px rgb(0 0 0 / 18%)}
.ptr-drawer-wide{width:min(760px,100%)}
.ptr-drawer-header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px}
.ptr-drawer-header h2{margin:0;font-size:20px;font-weight:600}
.ptr-drawer-body{flex:1;min-height:0;overflow:auto;padding:8px 16px 0;display:flex;flex-direction:column;gap:10px}
.ptr-drawer-body .ptr-panel-body{max-height:32vh}
.ptr-drawer-toolbar{display:flex;align-items:flex-end;gap:8px}
.ptr-drawer-footer{position:sticky;bottom:0;margin-top:auto;display:flex;gap:8px;padding:10px 0 14px;background:var(--ptr-surface);border-top:1px solid var(--ptr-border)}
.ptr-question-table{border:1px solid var(--ptr-border);border-radius:10px;overflow:hidden}
.ptr-question-head,.ptr-question-line{display:grid;grid-template-columns:32px 150px minmax(0,1fr) 32px;gap:8px;align-items:start;padding:8px 10px}
.ptr-question-head{background:var(--ptr-soft);font-size:12px;font-weight:600;color:var(--ptr-muted)}
.ptr-question-line{border-top:1px solid var(--ptr-border)}
.ptr-question-texts{display:flex;flex-direction:column;gap:4px;min-width:0}
.ptr-chip-draft{background:rgb(0 136 255 / 12%);color:var(--ptr-accent)}
.ptr-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.ptr-toolbar .ptr-input,.ptr-toolbar .ptr-select{height:1.75rem;padding:0 8px;font-size:12px}
.ptr-toolbar-search{width:220px}
.ptr-toolbar-select{width:auto;max-width:220px}
.ptr-review-top{flex-wrap:nowrap}
.ptr-review-heading{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;overflow:hidden}
.ptr-review-heading .ptr-review-title{flex-shrink:0;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ptr-ellipsis{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ptr-review-top .ptr-icon-button[data-back]{font-size:15px}
.ptr-review-bar{padding:6px 14px;gap:6px}
.ptr-launch-bar{padding:6px 14px}
.ptr-review-bar .ptr-link-button{max-width:12rem;color:var(--ptr-muted)}
.ptr-warning:is(span){padding:2px 8px}
.ptr-root .ptr-ghost{border-color:transparent;background:transparent}
.ptr-root .ptr-ghost:hover{border-color:var(--ptr-border)}
.ptr-root .ptr-ghost:focus{border-color:var(--ptr-accent);background:var(--ptr-surface)}
.ptr-th-stack{gap:2px}
.ptr-th-title{flex:1;min-width:0;height:1.6rem;padding:0 4px}
.ptr-th-input{width:100%;min-height:2.4rem;font-weight:400;color:var(--ptr-muted);padding:2px 4px}
.ptr-th-stack .ptr-th-sortable{align-items:center}
.ptr-table th.ptr-add-col,.ptr-table td.ptr-add-col{width:120px;min-width:120px;background:transparent;border-right:0}
.ptr-add{border:1px dashed var(--ptr-border);border-radius:8px;background:transparent;color:var(--ptr-muted);font:inherit;font-size:12px;padding:3px 10px;cursor:pointer;white-space:nowrap}
.ptr-add:hover{color:var(--ptr-text);border-color:var(--ptr-accent)}
.ptr-detail .ptr-ghost{flex:1;padding:2px 4px}
.ptr-review-bar .ptr-review-controls{gap:6px 8px}
.ptr-review-bar{padding:4px 10px}
.ptr-review-bar .ptr-select,.ptr-review-bar input[type=date],.ptr-review-bar .ptr-button{height:1.6rem;font-size:12px}
.ptr-review-bar [data-choice-provider]{width:5.5rem}
.ptr-review-bar [data-choice-model]{width:9rem}
.ptr-review-bar input[type=date]{padding:0 .5rem}
.ptr-progress-mini{display:inline-block;width:70px;min-width:70px;height:4px}
.ptr-home-bar{position:sticky;bottom:0;margin:auto -14px -12px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 14px;border-top:1px solid var(--ptr-glass-border);background:var(--ptr-glass-bg);backdrop-filter:blur(20px)}
.ptr-root{container-type:inline-size}
.ptr-tree-button{all:unset;cursor:pointer;font-weight:600;flex:1;min-width:0;white-space:nowrap}
.ptr-tree-button:hover{text-decoration:underline}
.ptr-tree-button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.ptr-tree-summary{white-space:normal;line-height:1.3}
.ptr-tree-rows{display:flex;flex-direction:column;gap:8px;margin:12px 0}
.ptr-tree-row{display:grid;grid-template-columns:minmax(120px,1fr) minmax(160px,2fr) auto auto;gap:8px;align-items:center}
@container (max-width:520px){.ptr-tree-row{grid-template-columns:1fr auto}.ptr-tree-row [data-tree-explanation]{grid-column:1;grid-row:2}}
@container (max-width:520px){.ptr-home-bar{flex-direction:column;align-items:stretch}.ptr-home-bar .ptr-spacer{display:none}}
`;
