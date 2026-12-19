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
.mek-board-review {
  box-sizing: border-box; width: min(540px, calc(100vw - 24px));
  max-height: min(740px, calc(100dvh - 24px)); margin: auto; padding: 0;
  color: var(--board-fg); overflow: hidden; overflow-wrap: anywhere;
  border: 1px solid var(--board-line); border-radius: 16px; background: var(--board-bg);
  box-shadow: 0 18px 50px color-mix(in srgb, CanvasText 18%, transparent);
}
.mek-board-review[open] { display: flex; flex-direction: column; }
.mek-board-review::backdrop { background: color-mix(in srgb, CanvasText 28%, transparent); }
.mek-board-review-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 8px; flex: none; max-height: 25dvh; overflow: auto; padding: 14px 18px; border-bottom: 1px solid var(--board-line); }
.mek-board-review-head .mek-board-detail-state { margin: 0 0 4px; }
.mek-board-review-head > button[data-review-action=cancel] { width: 36px; height: 36px; border: 0; color: var(--board-muted); font-size: 20px; line-height: 1; }
.mek-board-review-head > p { grid-column: 1 / -1; margin: 0; }
.mek-board-review-head h2 { margin: 0; font-size: 17px; line-height: 1.45; font-weight: 650; }
.mek-board-review-head h2:focus-visible { outline: none; }
.mek-board-review-form { display: flex; flex-direction: column; min-height: 0; margin: 0; }
.mek-board-review-body { display: grid; align-content: start; justify-items: stretch; gap: 16px; padding: 16px 18px; overflow: auto; overscroll-behavior: contain; }
.mek-board-review-body > * { min-width: 0; }
.mek-board-review-body p,.mek-board-review-body ul { margin: 0; white-space: pre-wrap; }
.mek-board-review-body ul { padding-inline-start: 20px; }
.mek-board-review-body > .mek-board-detail-section:first-child { border: 0; }
.mek-board-review-body small { color: var(--board-muted); }
.mek-board-review-body label { display: grid; gap: 6px; font-size: 14px; font-weight: 550; }
.mek-board-review-body textarea { width: 100%; min-height: 64px; font-weight: 400; }
.mek-board-review-actions { flex: none; display: flex; flex-wrap: wrap; justify-content: end; gap: 8px; padding: 12px 18px; border-top: 1px solid var(--board-line); }
.mek-board-review-actions:empty { display: none; }
.mek-board-review-actions button { min-width: 84px; min-height: 36px; padding-inline: 12px; }
.mek-board-review-actions button[data-review-action=missing] { margin-right: auto; padding-inline: 2px; font-size: 13px; border-color: transparent; color: var(--board-muted); text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 540px) {
  .mek-board-review-head,.mek-board-review-body,.mek-board-review-actions { padding: 12px; }
  .mek-board-review-head > button[data-review-action=cancel] { width: 44px; height: 44px; }
  .mek-board-review-actions button { flex: 1 0 auto; min-height: 44px; padding-inline: 9px; }
  .mek-board-review-body textarea { font-size: 16px; }
}
`
