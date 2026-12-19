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
  --board-faint: color-mix(in srgb, var(--board-fg) 4%, var(--board-bg));
  --board-line: color-mix(in srgb, var(--board-fg) 13%, var(--board-bg));
  --board-accent-wash: color-mix(in srgb, var(--board-accent) 9%, var(--board-bg));
  color: var(--board-fg);
  font: inherit;
  font-size: 14px; line-height: 1.5;
}
.mek-project-board { box-sizing: border-box; min-width: 0; max-width: 100%; padding: clamp(16px, 2.4vw, 28px); overflow: auto; container-type: inline-size; }
.mek-board-drawer {
  position: fixed; inset: 0 0 0 auto; margin: 0; max-width: 100%; overflow: hidden;
  height: 100dvh; max-height: none; box-sizing: border-box; padding: 0;
  border: 0; border-left: 1px solid var(--board-border); background: var(--board-bg); overscroll-behavior: contain;
}
.mek-board-drawer[open] { display: flex; flex-direction: column; animation: mek-project-board-enter 180ms ease-out; }
@keyframes mek-project-board-enter { from { transform: translateX(100%); } to { transform: translateX(0); } }
@media(prefers-reduced-motion: reduce) { .mek-board-drawer[open] { animation: none; } }
.mek-board-drawer > .mek-project-board { flex: 1; min-height: 0; }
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
  flex: none; min-height: 52px; box-sizing: border-box; padding: 8px 16px;
  border-bottom: 1px solid var(--board-line);
}
.mek-board-drawer > header strong { display: inline-flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 650; }
.mek-board-drawer > header strong::before {
  content: ''; width: 20px; height: 20px; border-radius: 5px;
  background: linear-gradient(var(--board-on-accent) 0 0) 5px 5px / 2px 10px no-repeat,
    linear-gradient(var(--board-on-accent) 0 0) 9px 5px / 2px 6px no-repeat,
    linear-gradient(var(--board-on-accent) 0 0) 13px 5px / 2px 8px no-repeat, var(--board-accent);
}
.mek-board-expanded {
  container-type: inline-size;
  width: min(1160px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
  border: 1px solid var(--board-border); border-radius: 14px;
  background: var(--board-bg); padding: 16px; box-sizing: border-box;
}
.mek-board-expanded::backdrop,.mek-board-drawer::backdrop { background: color-mix(in srgb, CanvasText 23%, transparent); }
.mek-project-board-content,.mek-project-board-columns,.mek-project-board-detail,.mek-project-board-form {
  display: grid; gap: 10px; min-width: 0; align-content: start;
}
.mek-project-board-project,.mek-project-board-form label { display: grid; gap: 5px; color: var(--board-muted); }
.mek-project-board-project { position: relative; min-width: 0; }
.mek-project-board-project:has(.mek-board-project-pop) { z-index: 5; }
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
.mek-project-board h2,.mek-board-expanded h2 { font-size: 14px; margin: 0; font-weight: 650; overflow-wrap: anywhere; }
.mek-board-head,.mek-board-tools,.mek-board-filters { display: flex; min-width: 0; align-items: center; gap: 6px; }
.mek-board-head { flex-wrap: wrap; justify-content: space-between; gap: 10px 18px; padding-block: 2px 4px; }
.mek-board-project-identity { display: grid; align-content: start; justify-items: start; min-width: 0; flex: 1 1 160px; }
.mek-board-project-summary { margin: 2px 0 0; color: var(--board-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.mek-board-head .mek-project-board-project {
  display: flex; align-items: center; gap: 8px; max-width: 100%;
  color: var(--board-muted); font-size: 13px; white-space: nowrap;
}
.mek-project-board .mek-board-project-trigger,.mek-board-expanded .mek-board-project-trigger {
  display: flex; align-items: center; gap: 6px; max-width: min(220px, 100%); min-width: 0; min-height: 32px;
  padding: 2px 8px; border-color: transparent; background: transparent;
  color: var(--board-fg); font-size: 14px; font-weight: 650; letter-spacing: -.01em;
}
.mek-project-board .mek-board-project-trigger::after,.mek-board-expanded .mek-board-project-trigger::after {
  content: ''; flex: none; width: 0; height: 0; opacity: .55;
  border-inline: 3.5px solid transparent; border-top: 4px solid currentColor;
}
.mek-board-project-trigger-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.mek-project-board .mek-board-project-trigger:hover,.mek-board-expanded .mek-board-project-trigger:hover { background: var(--board-faint); }
.mek-board-project-pop {
  position: absolute; z-index: 4; inset-inline-start: 0; top: calc(100% + 4px);
  display: grid; align-content: start; width: min(292px, 100cqi); max-height: min(320px, 70dvh);
  box-sizing: border-box; padding: 8px; overflow: hidden;
  border: 1px solid var(--board-border); border-radius: 12px; background: var(--board-bg);
  box-shadow: 0 8px 24px color-mix(in srgb, CanvasText 12%, transparent);
}
.mek-board-project-caption { margin: 0 2px 6px; color: var(--board-muted); font-size: 11px; line-height: 16px; }
.mek-board-project-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; min-height: 0; overflow: auto;
}
.mek-project-board .mek-board-project-card,.mek-board-expanded .mek-board-project-card {
  display: flex; align-items: center; gap: 8px; min-width: 0; padding: 6px 8px;
  border: 1px solid transparent; border-radius: 10px; background: var(--board-faint);
  color: inherit; font-size: 13px; line-height: 16px; text-align: start;
}
.mek-project-board .mek-board-project-card:hover,.mek-board-expanded .mek-board-project-card:hover { background: var(--board-hover); }
.mek-project-board .mek-board-project-card[aria-selected=true],.mek-board-expanded .mek-board-project-card[aria-selected=true],
.mek-project-board .mek-board-project-card[aria-selected=true]:hover,.mek-board-expanded .mek-board-project-card[aria-selected=true]:hover {
  border-color: color-mix(in srgb, var(--board-accent) 45%, var(--board-border)); background: var(--board-accent-wash);
}
.mek-board-project-mark {
  display: grid; place-items: center; flex: none; width: 22px; height: 22px; border-radius: 6px;
  background: var(--board-bg); color: var(--board-muted); font-size: 11px; font-weight: 650;
}
.mek-board-project-copy { display: grid; min-width: 0; }
.mek-board-project-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mek-board-project-count { color: var(--board-muted); font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; }
@container (max-width: 240px) {
  .mek-board-project-pop { width: 100cqi; }
  .mek-board-project-grid { grid-template-columns: minmax(0, 1fr); }
}
.mek-board-tools { flex: none; margin-inline-start: auto; }
.mek-board-tools button,.mek-board-filters button,.mek-board-drawer > header button { min-height: 34px; }
.mek-board-tools button:not([data-primary]),.mek-board-drawer > header button {
  display: inline-grid; place-items: center; min-width: 32px; padding: 6px;
  color: var(--board-muted); border-color: transparent; background: transparent;
}
.mek-board-tools button[data-primary] { padding-inline: 12px; font-weight: 600; }
.mek-board-tools button svg,.mek-board-filters svg { vertical-align: middle; }
.mek-board-drawer > header button { font-size: 21px; line-height: 1; }
.mek-board-filters { flex-wrap: wrap; padding-block: 4px 12px; border-bottom: 1px solid var(--board-line); }
.mek-board-filters input[type=search] { flex: 1 1 125px; max-width: 300px; min-height: 34px; border-color: var(--board-line); }
.mek-board-filters button { border-color: transparent; color: var(--board-muted); }
.mek-board-filters button[aria-pressed=true] { background: var(--board-accent-wash); color: var(--board-accent); border-color: transparent; }
.mek-board-workspace,.mek-board-list,.mek-board-inspector { min-width: 0; }
.mek-board-list { display: grid; align-content: start; gap: 14px; }
.mek-project-board-columns { align-items: start; gap: 14px; grid-template-columns: minmax(0,1fr); }
.mek-project-board-columns > section,.mek-project-board-archived {
  --lane-tone: #7887ae;
  display: grid; align-content: start; gap: 8px; min-width: 0;
  border-radius: 12px; padding: 12px; background: color-mix(in srgb, var(--lane-tone) 7%, var(--board-bg));
}
.mek-project-board-columns > [data-board-column=doing] { --lane-tone: #517dcf; }
.mek-project-board-columns > [data-board-column=review] { --lane-tone: #ad823b; }
.mek-project-board-columns > [data-board-column=done] {
  --lane-tone: #34886c;
  grid-column: 1 / -1; gap: 0; padding: 0; background: transparent;
}
.mek-project-board-columns > [data-board-column=done] > h2 { padding: 6px 2px 9px; justify-content: flex-start; gap: 8px; }
[data-board-column=done] > h2 .mek-board-count { background: var(--board-faint); }
.mek-board-workspace[data-selected=false] [data-board-column=done] > .mek-project-board-card {
  grid-template-columns: 16px minmax(0,1fr) auto; align-items: center; gap: 8px;
  min-height: 39px; box-sizing: border-box; padding: 7px 5px; border: 0; border-top: 1px solid var(--board-line);
  border-radius: 0; box-shadow: none; background: transparent;
}
.mek-board-workspace[data-selected=false] [data-board-column=done] > .mek-project-board-card:hover { background: var(--board-faint); }
.mek-board-workspace[data-selected=false] [data-board-column=done] .mek-project-board-card::before {
  content: ''; width: 8px; height: 4px; justify-self: center; transform: translateY(-1px) rotate(-45deg);
  border-inline-start: 1.7px solid var(--lane-tone); border-bottom: 1.7px solid var(--lane-tone);
}
.mek-board-workspace[data-selected=false] [data-board-column=done] .mek-project-board-card-title { display: block; white-space: nowrap; text-overflow: ellipsis; font-weight: 500; }
.mek-board-workspace[data-selected=false] [data-board-column=done] .mek-board-card-meta { justify-content: end; max-width: 150px; text-align: end; }
.mek-board-workspace[data-selected=false] [data-board-column=done] .mek-board-more { margin-top: 4px; justify-self: start; }
.mek-project-board-columns > section:not([data-board-column=done]) > .mek-board-empty {
  display: grid; place-items: center; min-height: 42px; border: 1px dashed color-mix(in srgb, var(--lane-tone) 35%, transparent); border-radius: 8px;
}
.mek-project-board-columns h2 {
  display: flex; justify-content: space-between; align-items: center; gap: 6px;
  padding: 0 2px 2px; font-size: 14px; line-height: 22px;
}
.mek-board-lane-title { display: inline-flex; align-items: center; gap: 8px; }
.mek-board-lane-title::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--lane-tone); flex: none; }
.mek-board-count { min-width: 20px; text-align: center; padding-inline: 3px; border-radius: 5px; background: var(--board-bg); color: var(--board-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.mek-board-empty { margin: 0; padding: 8px 5px; color: var(--board-muted); font-size: 12px; }
.mek-project-board-card {
  position: relative; display: grid; gap: 7px; align-content: start; min-width: 0; background: var(--board-bg);
  border: 1px solid var(--board-line); border-radius: 8px; padding: 10px; box-shadow: 0 1px 2px color-mix(in srgb, var(--board-fg) 4%, transparent);
}
.mek-project-board-card:has(.mek-project-board-card-title:hover),.mek-project-board-card:focus-within { border-color: var(--board-accent); }
.mek-project-board-card[data-selected=true] { background: var(--board-accent-wash); border-color: var(--board-accent); }
.mek-project-board .mek-project-board-card-title,.mek-board-expanded .mek-project-board-card-title {
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-width: 0;
  padding: 0; border: 0; border-radius: 2px; background: transparent; color: var(--board-fg);
  font-size: 14px; line-height: 1.45; font-weight: 600; text-align: start; white-space: normal; overflow-wrap: anywhere;
}
.mek-project-board-card-title::after { content: ''; position: absolute; inset: 0; }
.mek-project-board-card .mek-project-board-actions { position: relative; z-index: 1; justify-self: start; }
.mek-project-board-card small,.mek-project-board-muted,.mek-project-board-subtitle { color: var(--board-muted); }
.mek-board-card-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; min-width: 0; color: var(--board-muted); font-size: 12px; line-height: 1.4; overflow-wrap: anywhere; }
.mek-board-attention { color: var(--board-fg); box-shadow: inset 2px 0 #c98b24; padding-inline-start: 6px; }
.mek-board-list button.mek-board-more { justify-self: stretch; min-height: 30px; border-color: transparent; background: transparent; color: var(--board-muted); font-size: 12px; }
.mek-board-list button.mek-board-more:hover { background: var(--board-bg); color: var(--board-fg); }
.mek-board-history-section { padding-block-start: 6px; border-top: 1px solid var(--board-line); }
.mek-board-history-section > button { border: 0; color: var(--board-muted); }
.mek-board-history { display: grid; gap: 8px; min-width: 0; overflow-wrap: anywhere; padding-block: 8px; }
.mek-board-history select { max-width: 100%; }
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
.mek-project-board-content { container: mek-board-content / inline-size; gap: 12px; }
.mek-board-workspace[data-selected=true] > .mek-board-list { display: none; }
@container mek-board-content (max-width: 779px) {
  .mek-project-board-content[data-detail=true] > .mek-board-head,
  .mek-project-board-content[data-detail=true] > .mek-board-filters { display: none; }
}
@container mek-board-content (min-width: 650px) {
  .mek-project-board-columns { grid-template-columns: repeat(3, minmax(0,1fr)); gap: 20px 12px; }
  .mek-board-workspace[data-selected=false] [data-board-column]:not([data-board-column=done]) { min-height: 112px; box-sizing: border-box; }
}
@container mek-board-content (min-width: 780px) {
  .mek-board-workspace[data-selected=true] {
    display: grid; grid-template-columns: minmax(240px,.85fr) minmax(0,1.85fr); gap: 18px; align-items: start;
  }
  .mek-board-workspace[data-selected=true] > .mek-board-list { display: grid; }
  .mek-board-workspace[data-selected=true] .mek-project-board-columns { grid-template-columns: minmax(0,1fr); gap: 6px; }
  .mek-board-workspace[data-selected=true] .mek-project-board-columns > section { padding: 8px; gap: 5px; }
  .mek-board-workspace[data-selected=true] .mek-project-board-card { padding: 7px 9px; gap: 3px; }
  .mek-board-workspace[data-selected=true] .mek-project-board-columns > section > .mek-board-empty { display: none; }
  .mek-board-workspace[data-selected=true] > .mek-board-list,.mek-board-inspector {
    max-height: max(280px,calc(100dvh - 200px)); overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: thin;
  }
  .mek-board-workspace[data-selected=true] > .mek-board-list { padding-inline-end: 8px; }
  .mek-board-inspector { border-inline-start: 1px solid var(--board-line); padding: 0 4px 4px 20px; }
}
@container mek-board-content (max-width: 539px) {
  .mek-project-board-columns > section:has(.mek-board-empty) { grid-template-columns: 1fr auto; align-items: center; }
  .mek-project-board-columns > section:not([data-board-column=done]):has(.mek-board-empty) .mek-board-empty { min-height: 0; padding: 0 6px; border: 0; }
  .mek-board-workspace[data-selected=false] [data-board-column=done] .mek-board-card-meta { max-width: 90px; }
  .mek-board-head { gap: 8px; }
  .mek-board-project-identity { flex-basis: 110px; }
  .mek-board-project-summary { font-size: 11px; }
}
`
