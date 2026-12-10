export const styles = `
.mek-project-board,.mek-board-expanded,.mek-board-drawer {
  --board-bg: var(--dsw-alias-bg-base, Canvas);
  --board-fg: var(--dsw-alias-label-primary, CanvasText);
  --board-muted: var(--dsw-alias-label-secondary, color-mix(in srgb, CanvasText 66%, Canvas));
  --board-border: var(--dsw-alias-border-l, color-mix(in srgb, CanvasText 20%, Canvas));
  --board-hover: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, CanvasText 6%, Canvas));
  --board-accent: var(--dsw-alias-button-info-fill, Highlight);
  --board-on-accent: var(--dsw-alias-label-on-color, HighlightText);
  --board-error: var(--dsw-alias-state-error-primary, CanvasText);
  color: var(--board-fg);
  font: inherit;
  font-size: 13px;
}
.mek-project-board { box-sizing: border-box; min-width: 0; padding: 12px; overflow: auto; }
.mek-board-drawer {
  position: fixed; inset: 0 0 0 auto; margin: 0; max-width: 100%; overflow: hidden;
  height: 100dvh; max-height: none; box-sizing: border-box; padding: 0;
  border: 0; border-left: 1px solid var(--board-border); background: var(--board-bg); overscroll-behavior: contain;
}
.mek-board-drawer[open] { display: flex; flex-direction: column; animation: mek-project-board-enter 180ms ease-out; }
@keyframes mek-project-board-enter { from { transform: translateX(100%); } to { transform: translateX(0); } }
@media(prefers-reduced-motion: reduce) { .mek-board-drawer[open] { animation: none; } }
.mek-board-drawer > .mek-project-board { flex: 1; }
.mek-board-drawer-grip {
  position: absolute; inset: 0 auto 0 0; z-index: 1; width: 12px; cursor: ew-resize;
  touch-action: none; user-select: none;
}
.mek-board-drawer-grip::after {
  content: ''; position: absolute; top: 50%; left: 2px; width: 3px; height: 40px;
  transform: translateY(-50%); border-radius: 2px; background: var(--board-border);
}
.mek-board-drawer-grip:is(:hover,:focus-visible,:active)::after { background: var(--board-accent); }
.mek-board-drawer-grip:focus-visible { outline: 2px solid var(--board-accent); outline-offset: -2px; }
.mek-board-drawer > header {
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  border-bottom: 1px solid var(--board-border); padding: 10px 12px;
}
.mek-board-expanded {
  width: min(1160px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
  border: 1px solid var(--board-border); border-radius: 14px;
  background: var(--board-bg); padding: 14px; box-sizing: border-box;
}
.mek-board-expanded::backdrop,.mek-board-drawer::backdrop { background: color-mix(in srgb, CanvasText 23%, transparent); }
.mek-project-board-content,.mek-project-board-columns,.mek-project-board-detail,.mek-project-board-form {
  display: grid; gap: 10px; min-width: 0; align-content: start;
}
.mek-project-board-project,.mek-project-board-form label { display: grid; gap: 5px; color: var(--board-muted); }
.mek-project-board-project { padding-bottom: 10px; }
.mek-project-board-toolbar,.mek-project-board-actions {
  display: flex; flex-wrap: wrap; gap: 6px; align-items: center; min-width: 0;
}
.mek-project-board input,.mek-project-board select,.mek-project-board textarea,
.mek-board-expanded input,.mek-board-expanded select,.mek-board-expanded textarea {
  padding: 6px 8px; min-width: 0; border: 1px solid var(--board-border); border-radius: 7px;
  color: inherit; font: inherit; box-sizing: border-box; background: var(--board-bg);
}
.mek-project-board-toolbar input[type=search] { flex: 1; width: 130px; max-width: 300px; }
.mek-project-board textarea,.mek-board-expanded textarea { resize: vertical; }
.mek-project-board button,.mek-board-expanded button,.mek-board-drawer > header button {
  padding: 5px 8px; background: var(--board-bg); border: 1px solid var(--board-border);
  color: inherit; border-radius: 7px; font: inherit; cursor: pointer;
}
.mek-project-board button:hover,.mek-board-expanded button:hover,.mek-board-drawer > header button:hover { background: var(--board-hover); }
.mek-project-board button[aria-pressed=true],.mek-board-expanded button[aria-pressed=true] { border-color: var(--board-accent); }
.mek-project-board button[data-primary],.mek-board-expanded button[data-primary] {
  background: var(--board-accent); color: var(--board-on-accent); border-color: var(--board-accent);
}
.mek-project-board button:disabled,.mek-board-expanded button:disabled { opacity: .48; cursor: default; }
.mek-project-board :focus-visible,.mek-board-expanded :focus-visible,.mek-board-drawer > header :focus-visible {
  outline: 2px solid var(--board-accent); outline-offset: 2px;
}
.mek-project-board-columns > section,.mek-project-board-archived { display: grid; align-content: start; gap: 7px; border-radius: 10px; min-width: 0; background: var(--board-hover); padding: 8px; }
.mek-project-board h2,.mek-board-expanded h2 { font-size: 13px; margin: 0; font-weight: 650; overflow-wrap: anywhere; }
.mek-project-board-columns h2 { display: flex; justify-content: space-between; gap: 5px; align-items: center; }
.mek-project-board-columns h2 span { font-size: 11px; color: var(--board-muted); font-variant-numeric: tabular-nums; }
.mek-project-board-card {
  display: grid; gap: 5px; align-content: start; min-width: 0; background: var(--board-bg);
  border: 1px solid var(--board-border); border-radius: 8px; padding: 6px;
}
.mek-project-board .mek-project-board-card-title,.mek-board-expanded .mek-project-board-card-title {
  font-weight: 600; text-align: start; border: 0; white-space: normal; padding: 4px; overflow-wrap: anywhere;
}
.mek-project-board-card small,.mek-project-board-muted,.mek-project-board-subtitle { color: var(--board-muted); }
.mek-project-board-card small { padding-inline: 4px; overflow-wrap: anywhere; }
.mek-project-board-detail { max-width: 620px; width: 100%; justify-self: center; }
.mek-project-board-detail h2 { font-size: 17px; }
.mek-project-board-detail > button { justify-self: start; }
.mek-project-board-execution { display: grid; gap: 6px; margin: 0; }
.mek-project-board-execution > div { display: flex; flex-wrap: wrap; gap: 4px 9px; min-width: 0; }
.mek-project-board-execution dt { color: var(--board-muted); }
.mek-project-board-execution dd { margin: 0; overflow-wrap: anywhere; }
.mek-project-board-detail p { margin: 2px 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.mek-project-board-detail ul,.mek-project-board-detail ol { margin-block: 5px; padding-inline-start: 20px; }
.mek-project-board-form,.mek-project-board-report { border: 1px solid var(--board-border); border-radius: 8px; padding: 10px; }
.mek-board-repeat-fields,.mek-board-repeat-detail { display: grid; gap: 8px; min-width: 0; padding-inline-start: 10px; border-inline-start: 2px solid var(--board-border); }
.mek-board-repeat-fields p { margin: 0; color: var(--board-muted); }
.mek-project-board-form label.mek-board-repeat-auto { display: flex; align-items: center; gap: 6px; color: inherit; }
.mek-board-repeat-auto input { margin: 0; }
.mek-project-board-form .mek-project-board-actions { justify-content: end; }
.mek-project-board-error { color: var(--board-error); }
.mek-project-board-history summary { cursor: pointer; }
.mek-project-board-history time { margin-inline-start: 6px; color: var(--board-muted); font-size: 11px; }
.mek-project-board-content { container: mek-board-content / inline-size; }
@container mek-board-content (min-width: 540px) {
  .mek-project-board-columns { grid-template-columns: repeat(2, minmax(0,1fr)); }
}
@container mek-board-content (min-width: 960px) {
  .mek-project-board-columns { grid-template-columns: repeat(4, minmax(0,1fr)); }
}
.mek-board-expanded .mek-project-board-columns { grid-template-columns: repeat(4, minmax(0,1fr)); align-items: stretch; }
.mek-board-expanded .mek-project-board-columns > section { min-height: 115px; }
@media(max-width: 760px) { .mek-board-expanded .mek-project-board-columns { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media(max-width: 470px) { .mek-board-expanded .mek-project-board-columns { grid-template-columns: minmax(0,1fr); } }
`
