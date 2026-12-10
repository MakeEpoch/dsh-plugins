export const detailStyles = `
.mek-project-board-detail[data-board-detail] {
  display: grid; align-content: start; justify-self: start; gap: 20px;
  box-sizing: border-box; width: 100%; max-width: 860px; min-width: 0;
  padding: 4px 0 16px; overflow-wrap: anywhere; line-height: 1.55;
}
.mek-board-detail-heading,.mek-board-detail-section { display: grid; min-width: 0; align-content: start; gap: 10px; }
.mek-project-board-detail .mek-board-detail-back,.mek-project-board-detail .mek-board-detail-link {
  justify-self: start; border-color: transparent; background: transparent; color: var(--board-muted);
}
.mek-project-board-detail .mek-board-detail-back { margin-inline-start: -5px; padding: 3px 5px; font-size: 12px; }
.mek-board-detail-state,.mek-board-detail-owner { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--board-muted); }
.mek-board-detail-state { margin-top: 2px; font-size: 12px; font-weight: 600; }
.mek-board-detail-state [data-column] { display: inline-flex; align-items: center; gap: 6px; }
.mek-board-detail-state [data-column]::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--board-muted); }
.mek-board-detail-state [data-column=doing]::before { background: var(--board-accent); }
.mek-board-detail-state [data-column=review]::before { background: #ba8126; }
.mek-board-detail-state [data-column=done]::before { background: #439773; }
.mek-project-board-detail[data-board-detail] h2 { margin: 0; font-size: 22px; line-height: 1.35; font-weight: 650; letter-spacing: -.015em; }
.mek-board-detail-owner { font-size: 13px; }
.mek-board-detail-owner strong { font-weight: 550; color: var(--board-fg); }
.mek-board-detail-controls { gap: 6px; }
.mek-board-detail-controls:empty { display: none; }
.mek-board-detail-controls button { min-height: 32px; }
.mek-board-detail-section { gap: 7px; padding-top: 16px; border-top: 1px solid var(--board-border); }
.mek-board-detail-section h3,.mek-board-detail-section h4 { margin: 0; }
.mek-board-detail-section h3 { font-size: 14px; font-weight: 650; }
.mek-board-detail-section h4 { font-size: 12px; font-weight: 600; color: var(--board-muted); }
.mek-board-detail-section p,.mek-board-detail-section li { font-size: 14px; }
.mek-project-board-detail .mek-board-detail-section ul { margin: 0; padding-inline-start: 20px; }
.mek-board-detail-section li+li { margin-top: 4px; }
.mek-board-detail-section li::marker { color: var(--board-muted); }
.mek-board-detail-result { padding: 14px 16px; background: var(--board-hover); border: 0; border-radius: 10px; }
.mek-board-detail-notice { color: var(--board-muted); font-size: 12px; }
.mek-board-detail-footer { border-top: 1px solid var(--board-border); padding-top: 8px; }
`
