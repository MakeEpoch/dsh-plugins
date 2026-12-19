// Generated from client/ by build-client.mjs.
window.__ModuleLoader__.load({
  id: 'dsh-mek-board',
  factory: (require) => {
const module = { exports: {} }
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// client/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react7 = __toESM(require("react"), 1);

// client/drafts.js
function createDrafts() {
  const values = /* @__PURE__ */ new Map();
  return (projectId, mode, card, sessionId) => {
    const key = JSON.stringify([projectId, mode, card?.id, sessionId]);
    const version = JSON.stringify([card?.revision, card?.botVersion]);
    return {
      read() {
        const saved = values.get(key);
        return saved?.version === version ? saved.fields : void 0;
      },
      changed() {
        return values.has(key) && values.get(key).version !== version;
      },
      save(fields) {
        values.delete(key);
        values.set(key, { version, fields });
        if (values.size > 48) values.delete(values.keys().next().value);
      },
      clear() {
        if (values.get(key)?.version === version) values.delete(key);
      }
    };
  };
}

// client/board.jsx
var import_react4 = __toESM(require("react"), 1);

// client/api.js
async function request(endpoint, payload, signal) {
  const response = await fetch(new URL("api/mek/board", document.baseURI), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ endpoint, payload }),
    signal
  });
  const result = await response.json().catch(() => null);
  if (response.ok && result?.ok === true) return result.value;
  const error = new Error(result?.error?.message ?? `Project board request failed (HTTP ${response.status}).`);
  error.code = result?.error?.code;
  throw error;
}
var boardTopic = (id2) => `mek.board.p-${id2}`;
function newestBoard(current, incoming, projectId) {
  if (incoming?.projectId !== projectId || !Array.isArray(incoming.cards)) return current;
  if (current?.projectId !== projectId) return incoming;
  if (incoming.revision < current.revision) return current;
  if (incoming.revision === current.revision && incoming.generation === current.generation && incoming.snapshotOrder < current.snapshotOrder) return current;
  return incoming;
}
function mergeBoardEvent(current, event, data, projectId) {
  if (event === "board") return newestBoard(current, data, projectId);
  if (event !== "board-patch" || current?.projectId !== projectId || data?.projectId !== projectId) return current;
  return newestBoard(current, { ...current, ...data }, projectId);
}

// client/style.js
var styles = `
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
`;

// client/detail-style.js
var detailStyles = `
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
`;

// client/form-style.js
var formStyles = `
.mek-project-board-form.mek-board-editor {
  box-sizing: border-box; container-type: inline-size;
  width: 100%; max-width: 760px; min-width: 0; justify-self: start;
  gap: 18px; padding: 16px; border: 1px solid var(--board-border);
  border-radius: 12px; background: var(--board-bg); color: var(--board-fg);
}
.mek-board-editor .mek-board-editor-head { display: grid; gap: 5px; }
.mek-board-editor .mek-board-editor-head h2 { margin: 0; font-weight: 650; font-size: 19px; line-height: 1.4; }
.mek-board-editor .mek-board-editor-head p { margin: 0; line-height: 1.55; color: var(--board-muted); }
.mek-board-field-pair,.mek-board-field-stack { display: grid; align-content: start; align-items: start; gap: 12px; min-width: 0; }
.mek-project-board-form.mek-board-editor label { gap: 6px; min-width: 0; font-size: 13px; font-weight: 550; color: var(--board-fg); }
.mek-board-editor :is(input:not([type=checkbox]),select,textarea) { width: 100%; min-height: 36px; font-size: 14px; font-weight: 400; line-height: 1.45; }
.mek-board-editor input.mek-board-title-field { font-size: 16px; font-weight: 550; }
.mek-board-editor .mek-board-repeat-auto { display: flex; }
.mek-board-editor .mek-board-repeat-auto input { flex: none; width: auto; }
.mek-board-extra-fields { min-width: 0; border-block: 1px solid var(--board-border); }
.mek-board-extra-fields > summary { cursor: pointer; padding-block: 12px; font-weight: 550; }
.mek-board-extra-fields > div { padding: 0 0 14px; }
.mek-board-dependencies { border: 0; padding: 0; margin: 0; min-width: 0; }
.mek-board-dependencies legend { padding: 0; font-weight: 550; font-size: 13px; }
.mek-board-dependencies > div { display: grid; gap: 2px; margin-top: 6px; max-height: 9rem; overflow: auto; }
.mek-board-editor .mek-board-dependencies label { display: flex; align-items: baseline; gap: 8px; padding: 4px; font-weight: 400; cursor: pointer; overflow-wrap: anywhere; }
.mek-board-dependencies input[type=checkbox] { flex: none; margin: 0; accent-color: var(--board-accent); }
.mek-board-editor .mek-board-form-footer { display: flex; justify-content: end; flex-wrap: wrap; gap: 8px; }
.mek-board-form-footer button { min-height: 36px; }
.mek-board-editor .mek-board-form-footer button:first-child:not(:nth-last-child(2)) { margin-right: auto; border-color: transparent; color: var(--board-muted); }
@media(max-width: 540px) {
  .mek-project-board-form.mek-board-editor { padding: 12px; gap: 14px; }
  .mek-board-editor :is(input:not([type=checkbox]),select,textarea) { font-size: 16px; }
  .mek-board-editor .mek-board-form-footer { gap: 4px; }
  .mek-board-form-footer button { min-height: 44px; }
}
@container (min-width: 540px) {
  .mek-board-editor > .mek-board-field-pair { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 18px; }
}
`;

// client/execution.js
var manual = Object.freeze({ mode: "manual" });
var inherit = Object.freeze({ mode: "inherit" });
function executionFor(card, defaultExecution) {
  const configured = card?.execution ?? (card?.bot?.target ? { mode: "bot", target: card.bot.target, ...card.bot.worker ? { worker: card.bot.worker } : {} } : card?.external ? { mode: "bot", target: card.targetId } : card ? manual : inherit);
  return {
    configured,
    effective: card?.effectiveExecution ?? (configured.mode === "inherit" ? defaultExecution ?? manual : configured)
  };
}
function changeExecution(execution, field, value) {
  if (field === "mode") return { mode: value };
  if (field === "target") return { mode: "bot", ...value ? { target: value } : {} };
  if (field === "worker" && execution.mode === "bot") {
    const { worker: _worker, ...rest } = execution;
    return { ...rest, ...value ? { worker: value } : {} };
  }
  return execution;
}
function executionReady(execution, targets, sessionAvailable = true) {
  if (execution.mode === "session") return sessionAvailable;
  if (execution.mode !== "bot") return true;
  const target = targets.find((item) => item.id === execution.target);
  return Boolean(target && (!execution.worker || target.workers?.some((worker) => worker.id === execution.worker)));
}

// client/completed.jsx
var import_react = __toESM(require("react"), 1);

// client/locale.js
var getLanguage = () => globalThis.navigator?.language;
function configureLanguage(read) {
  getLanguage = read;
}
var label = (en, zh) => getLanguage()?.startsWith("zh") ? zh : en;

// client/completed-style.js
var completedStyles = `
.mek-board-completed {
  width:min(640px,calc(100vw - 24px)); max-width:100%; max-height: min(78dvh,720px);
  padding:0; border:1px solid var(--board-line); border-radius:14px; box-sizing:border-box;
  color:var(--board-fg); background:var(--board-bg); overflow:hidden;
  box-shadow:0 12px 52px color-mix(in srgb,CanvasText 18%,transparent); font:inherit;
}
.mek-board-completed[open] { display:flex; flex-direction:column; }
.mek-board-completed::backdrop { background:color-mix(in srgb,CanvasText 24%,transparent); }
.mek-completed-head,.mek-completed-pages { display:flex; align-items:center; gap:8px; padding:12px 16px; flex:none; }
.mek-completed-head { justify-content:space-between; }
.mek-completed-head h2 { display:flex; align-items:center; gap:8px; margin:0; font-size:17px; font-weight:650; }
.mek-completed-head h2 span { font-size:12px; font-variant-numeric:tabular-nums; background:var(--board-faint); border-radius:5px; padding:2px 6px; color:var(--board-muted); }
.mek-board-completed button { cursor:pointer; font:inherit; color:inherit; }
.mek-completed-head button { border:0; border-radius:6px; width:32px; height:32px; padding:0; font-size:21px; background:transparent; }
.mek-completed-head button:hover { background:var(--board-faint); }
.mek-completed-search { flex:none; padding:0 16px 12px; }
.mek-completed-search input { width:100%; min-height:36px; box-sizing:border-box; padding:6px 10px; border:1px solid var(--board-line); border-radius:7px; background:var(--board-bg); color:inherit; font:inherit; }
.mek-completed-list { flex:1 1 auto; min-height:0; overflow:auto; overscroll-behavior:contain; padding:0 16px; }
.mek-completed-list button {
  display:grid; grid-template-columns:14px minmax(0,1fr) auto; align-items:center; gap:10px;
  width:100%; min-height:42px; padding:8px 3px; border:0; border-top:1px solid var(--board-line);
  border-radius:0; text-align:start; background:transparent;
}
.mek-completed-list button::before { content:''; width:8px; height:4px; border-inline-start:2px solid #34886c; border-bottom:2px solid #34886c; transform:translateY(-1px) rotate(-45deg); }
.mek-completed-list button:hover { background:var(--board-faint); }
.mek-completed-title { overflow-wrap:anywhere; }
.mek-completed-list small { max-width:110px; color:var(--board-muted); overflow-wrap:anywhere; text-align:end; }
.mek-completed-list p { margin:0; padding:24px 2px; color:var(--board-muted); }
.mek-completed-pages { border-top:1px solid var(--board-line); }
.mek-completed-pages span { flex:1; color:var(--board-muted); font-size:12px; font-variant-numeric:tabular-nums; }
.mek-completed-pages button { min-height:32px; padding:4px 8px; border:1px solid var(--board-line); border-radius:6px; background:var(--board-bg); }
.mek-completed-pages button:disabled { opacity:.45; cursor:default; }
.mek-board-completed :focus-visible { outline:2px solid var(--board-accent); outline-offset:-2px; }
@media(max-width:520px) {
  .mek-board-completed { max-height:88dvh; }
  .mek-completed-list small { max-width:74px; }
}
`;

// client/completed.jsx
var pageSize = 12;
function executor(card, targets, defaultExecution) {
  const { effective } = executionFor(card, defaultExecution);
  if (effective.mode === "session") return label("DSH session", "DSH 会话");
  if (effective.mode !== "bot") return label("Manual", "手动处理");
  const target = targets.find((candidate) => candidate.id === effective.target);
  return target?.workers?.find((worker) => worker.id === effective.worker)?.title ?? target?.title ?? "Bot";
}
function CompletedCards({ cards, query, setQuery, page, setPage, select, close, returnId, targets = [], defaultExecution }) {
  const dialog = (0, import_react.useRef)(null);
  const list = (0, import_react.useRef)(null);
  const pendingFocus = (0, import_react.useRef)(returnId);
  const lastView = (0, import_react.useRef)({ page, query });
  const term = query.trim().toLocaleLowerCase();
  const matches = cards.filter((card) => !term || card.title.toLocaleLowerCase().includes(term));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.max(0, Math.min(page, pages - 1));
  const start = current * pageSize;
  const visible = matches.slice(start, start + pageSize);
  (0, import_react.useLayoutEffect)(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  (0, import_react.useLayoutEffect)(() => {
    if (pendingFocus.current) {
      const index = matches.findIndex((card) => card.id === pendingFocus.current);
      if (index >= 0) {
        const targetPage = Math.floor(index / pageSize);
        if (page !== targetPage) {
          setPage(targetPage);
          return;
        }
        const row = list.current.querySelector(`[data-history-card="${CSS.escape(pendingFocus.current)}"]`);
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: "nearest" });
      }
      pendingFocus.current = void 0;
    } else if (lastView.current.page !== page || lastView.current.query !== query) {
      list.current.scrollTop = 0;
    }
    lastView.current = { page, query };
    if (page !== current) setPage(current);
  }, [page, current, query, cards, setPage]);
  const title = label("Completed cards", "已完成卡片");
  return /* @__PURE__ */ import_react.default.createElement(
    "dialog",
    {
      ref: dialog,
      className: "mek-board-completed",
      "aria-label": title,
      onCancel: (event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    },
    /* @__PURE__ */ import_react.default.createElement("style", null, completedStyles),
    /* @__PURE__ */ import_react.default.createElement("header", { className: "mek-completed-head" }, /* @__PURE__ */ import_react.default.createElement("h2", null, title, /* @__PURE__ */ import_react.default.createElement("span", null, cards.length)), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", "aria-label": label("Close completed cards", "关闭已完成卡片"), title: label("Close", "关闭"), onClick: close }, "×")),
    /* @__PURE__ */ import_react.default.createElement("div", { className: "mek-completed-search" }, /* @__PURE__ */ import_react.default.createElement(
      "input",
      {
        type: "search",
        autoFocus: true,
        "aria-label": label("Search completed cards", "搜索已完成卡片"),
        placeholder: label("Search completed cards", "搜索已完成卡片"),
        value: query,
        onChange: (event) => {
          setQuery(event.target.value);
          setPage(0);
        }
      }
    )),
    /* @__PURE__ */ import_react.default.createElement("div", { className: "mek-completed-list", ref: list }, visible.map((card) => /* @__PURE__ */ import_react.default.createElement("button", { type: "button", key: card.id, "data-history-card": card.id, onClick: () => select(card.id) }, /* @__PURE__ */ import_react.default.createElement("span", { className: "mek-completed-title" }, card.title), /* @__PURE__ */ import_react.default.createElement("small", null, executor(card, targets, defaultExecution)))), !visible.length && /* @__PURE__ */ import_react.default.createElement("p", { role: "status" }, term ? label("No matching cards", "没有符合条件的卡片") : label("No completed cards", "暂无已完成卡片"))),
    /* @__PURE__ */ import_react.default.createElement("footer", { className: "mek-completed-pages" }, /* @__PURE__ */ import_react.default.createElement("span", { "aria-live": "polite" }, matches.length ? label(`${start + 1}–${start + visible.length} of ${matches.length}`, `第 ${start + 1}–${start + visible.length} 张，共 ${matches.length} 张`) : label("0 cards", "共 0 张")), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", disabled: current === 0, onClick: () => setPage(current - 1) }, label("Previous page", "上一页")), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", disabled: current === pages - 1, onClick: () => setPage(current + 1) }, label("Next page", "下一页")))
  );
}

// client/repeat.jsx
var import_react2 = __toESM(require("react"), 1);
var weekdays = [
  ["Sunday", "周日"],
  ["Monday", "周一"],
  ["Tuesday", "周二"],
  ["Wednesday", "周三"],
  ["Thursday", "周四"],
  ["Friday", "周五"],
  ["Saturday", "周六"]
];
function readRepeat(form) {
  const kind2 = form.get("repeatKind");
  if (!kind2) return null;
  const autoStart = form.has("repeatAutoStart");
  if (kind2 === "after") return { kind: kind2, days: Number(form.get("repeatDays")), autoStart };
  return { kind: kind2, time: form.get("repeatTime"), ...kind2 === "weekly" ? { weekday: Number(form.get("repeatWeekday")) } : {}, autoStart };
}
function RepeatFields({ draft, initial, canAutoStart }) {
  const [kind2, setKind] = (0, import_react2.useState)(draft?.repeatKind ?? initial?.kind ?? "");
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("label", null, label("Repeat", "重复"), /* @__PURE__ */ import_react2.default.createElement("select", { "aria-label": label("Repeat", "重复"), name: "repeatKind", value: kind2, onChange: (event) => setKind(event.target.value) }, /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, label("Does not repeat", "不重复")), /* @__PURE__ */ import_react2.default.createElement("option", { value: "daily" }, label("Daily", "每天")), /* @__PURE__ */ import_react2.default.createElement("option", { value: "weekly" }, label("Weekly", "每周")), /* @__PURE__ */ import_react2.default.createElement("option", { value: "after" }, label("After acceptance", "验收通过后")))), kind2 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-board-repeat-fields" }, kind2 === "weekly" && /* @__PURE__ */ import_react2.default.createElement("label", null, label("Day of week", "星期"), /* @__PURE__ */ import_react2.default.createElement("select", { "aria-label": label("Day of week", "星期"), name: "repeatWeekday", defaultValue: draft?.repeatWeekday ?? initial?.weekday ?? 1 }, [1, 2, 3, 4, 5, 6, 0].map((day) => /* @__PURE__ */ import_react2.default.createElement("option", { key: day, value: day }, label(...weekdays[day]))))), kind2 === "after" ? /* @__PURE__ */ import_react2.default.createElement("label", null, label("Days after acceptance", "验收通过后间隔天数"), /* @__PURE__ */ import_react2.default.createElement("input", { required: true, type: "number", name: "repeatDays", min: "1", max: "365", step: "1", defaultValue: draft?.repeatDays ?? initial?.days ?? 7 })) : /* @__PURE__ */ import_react2.default.createElement("label", null, label("Time (Beijing)", "北京时间"), /* @__PURE__ */ import_react2.default.createElement("input", { required: true, type: "time", name: "repeatTime", defaultValue: draft?.repeatTime ?? initial?.time ?? "09:00" })), /* @__PURE__ */ import_react2.default.createElement("p", null, kind2 === "after" ? label("The interval begins when this card is accepted.", "本期验收通过后开始计时。") : label("A scheduled occurrence is skipped while this card is still open.", "到点时本期尚未验收，将跳过该次。")), canAutoStart ? /* @__PURE__ */ import_react2.default.createElement("label", { className: "mek-board-repeat-auto" }, /* @__PURE__ */ import_react2.default.createElement("input", { type: "checkbox", name: "repeatAutoStart", defaultChecked: draft?.repeatAutoStart ?? initial?.autoStart === true }), label("Automatically start future cards", "自动开始后续卡片")) : /* @__PURE__ */ import_react2.default.createElement("p", null, label("Future cards enter To do. Choose a Bot or DSH session to enable automatic start.", "后续卡片进入待办。选择 Bot 或 DSH 会话可启用自动开始。"))));
}
function repeatLabel(rule) {
  if (rule.kind === "after") return label(`${rule.days} days after acceptance`, `验收通过 ${rule.days} 天后`);
  const period = rule.kind === "daily" ? label("Daily", "每天") : label(`Every ${weekdays[rule.weekday][0]}`, `每${weekdays[rule.weekday][1]}`);
  return label(`${period} at ${rule.time} (Beijing)`, `${period} ${rule.time}（北京时间）`);
}
function RepeatDetails({ card, select, stop, saving }) {
  if (!card.repeat && !card.previousCardId && !card.nextCardId && !card.autoStartError && !card.repeatError) return null;
  const due = card.nextRepeatAt;
  const when = due && new Date(due).toLocaleString(label("en-US", "zh-CN"), {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  return /* @__PURE__ */ import_react2.default.createElement("section", { className: "mek-board-repeat-detail", "aria-label": label("Recurring cards", "重复卡片") }, card.repeat && /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("strong", null, repeatLabel(card.repeat)), /* @__PURE__ */ import_react2.default.createElement("div", null, card.repeat.autoStart ? label("Automatically start future cards", "自动开始后续卡片") : label("Add future cards to To do", "后续卡片加入待办")), !card.repeatError && /* @__PURE__ */ import_react2.default.createElement("div", null, when ? /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, due <= Date.now() ? label("Due", "已到期") : label("Next due", "下次到期"), " · ", /* @__PURE__ */ import_react2.default.createElement("time", { dateTime: new Date(due).toISOString() }, when, " ", label("Beijing time", "北京时间"))) : label("Next occurrence will be scheduled after acceptance.", "下期时间待本期验收后确定。"))), card.autoStartError && /* @__PURE__ */ import_react2.default.createElement("p", { role: "status", className: "mek-project-board-error" }, label("Automatic start needs attention", "自动开始需要处理"), " · ", card.autoStartError), card.repeatError && /* @__PURE__ */ import_react2.default.createElement("p", { role: "status", className: "mek-project-board-error" }, label("Repeat paused", "重复已暂停"), " · ", card.repeatError), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-actions" }, card.previousCardId && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: () => select(card.previousCardId) }, label("Previous card", "上一期卡片")), card.nextCardId && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: () => select(card.nextCardId) }, label("Next card", "下一期卡片")), card.repeat && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: stop, disabled: saving }, label("Stop repeating", "停止重复"))));
}

// client/counts.js
function columnCounts(cards) {
  let review = 0;
  let todo = 0;
  if (!Array.isArray(cards)) return { review, todo };
  for (const card of cards) {
    if (!card || card.archivedAt) continue;
    if (card.column === "review") review += 1;
    else if (card.column === "todo") todo += 1;
  }
  return { review, todo };
}
function projectCounts(list, live) {
  if (!Array.isArray(live?.counts) || live.generation === list.generation && live.snapshotOrder < list.snapshotOrder) return list.projects;
  const index = new Map(live.counts.map((item) => [item.id, item]));
  return list.projects.map((project) => {
    const value = index.get(project.id);
    return { ...project, review: value?.review ?? null, todo: value?.todo ?? null };
  });
}

// client/review-dialog.js
function opensReviewDialog(card) {
  return card?.column === "review" && !card.archivedAt;
}

// client/review-dialog.jsx
var import_react3 = __toESM(require("react"), 1);
function lines(items) {
  return items?.map((item, index) => /* @__PURE__ */ import_react3.default.createElement("li", { key: index }, typeof item === "string" ? item : item.label ?? item.path));
}
function ReviewDialog({ card, draft, saving, error, execute, close, openSession, openBotTask }) {
  const dialogue = (0, import_react3.useRef)(null);
  const body = (0, import_react3.useRef)(null);
  const sending = (0, import_react3.useRef)(false);
  const report = card.report;
  const canReview = card.external !== true && !card.pendingAction;
  const [restored] = (0, import_react3.useState)(() => canReview && draft?.read());
  const [feedback, setFeedback] = (0, import_react3.useState)(restored?.feedback ?? "");
  const [editing, setEditing] = (0, import_react3.useState)(Boolean(restored?.editing));
  const returning = canReview && editing;
  const sourceTask = card.external === true && card.targetId && openBotTask;
  const ready = Boolean(report?.summary?.trim() && report?.evidence?.trim());
  (0, import_react3.useLayoutEffect)(() => {
    const node = dialogue.current;
    if (!node.open) node.showModal();
    return () => {
      if (node.open) node.close();
    };
  }, []);
  (0, import_react3.useLayoutEffect)(() => {
    if (body.current) body.current.scrollTop = 0;
    dialogue.current?.querySelector?.(returning ? "textarea" : "h2")?.focus({ preventScroll: true });
  }, [returning]);
  const change = (editing2, value = feedback) => {
    setEditing(editing2);
    setFeedback(value);
    if (value) draft?.save({ editing: editing2, feedback: value });
    else draft?.clear();
  };
  const finish = async (endpoint, values) => {
    if (saving || sending.current) return;
    sending.current = true;
    const base = { id: card.id, revision: card.revision, ...card.botVersion !== void 0 && { botVersion: card.botVersion } };
    try {
      if (await execute(endpoint, { ...base, ...values })) {
        draft?.clear();
        close();
      }
    } finally {
      sending.current = false;
    }
  };
  const submit = (event) => {
    event.preventDefault();
    if (returning && feedback.trim()) return finish("return", { feedback: feedback.trim() });
  };
  return /* @__PURE__ */ import_react3.default.createElement(
    "dialog",
    {
      className: "mek-board-review",
      ref: dialogue,
      "aria-labelledby": "mek-board-review-title",
      onCancel: (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!saving && !sending.current) close();
      }
    },
    /* @__PURE__ */ import_react3.default.createElement("header", { className: "mek-board-review-head" }, /* @__PURE__ */ import_react3.default.createElement("div", null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "mek-board-detail-state" }, /* @__PURE__ */ import_react3.default.createElement("span", { "data-column": "review" }, returning ? label("Request changes", "打回修改") : label("Review", "待验收"))), /* @__PURE__ */ import_react3.default.createElement("h2", { id: "mek-board-review-title", tabIndex: -1 }, card.title)), /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", "data-review-action": "cancel", disabled: saving, "aria-label": label("Close", "关闭"), onClick: close }, "×"), error && /* @__PURE__ */ import_react3.default.createElement("p", { role: "alert", className: "mek-project-board-error" }, error)),
    /* @__PURE__ */ import_react3.default.createElement("form", { className: "mek-board-review-form", onSubmit: submit }, /* @__PURE__ */ import_react3.default.createElement("div", { className: "mek-board-review-body", ref: body }, returning ? /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("label", null, label("Reason for changes", "打回原因"), /* @__PURE__ */ import_react3.default.createElement(
      "textarea",
      {
        required: true,
        maxLength: 8e3,
        rows: 5,
        value: feedback,
        disabled: saving,
        placeholder: label("What needs to change?", "说明哪里需要修改，或还缺少什么"),
        onChange: (event) => change(true, event.target.value)
      }
    )), restored && /* @__PURE__ */ import_react3.default.createElement("small", null, label("Draft restored", "已恢复草稿"))) : /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, draft?.changed() && /* @__PURE__ */ import_react3.default.createElement("p", { role: "status" }, label("The result changed. Review this version again.", "任务结果已更新，请查看最新交付。")), report && /* @__PURE__ */ import_react3.default.createElement("section", { className: "mek-board-detail-section mek-board-detail-result" }, /* @__PURE__ */ import_react3.default.createElement("h3", null, label("Result", "交付结果")), report.summary && /* @__PURE__ */ import_react3.default.createElement("p", null, report.summary), report.evidence && /* @__PURE__ */ import_react3.default.createElement("div", null, /* @__PURE__ */ import_react3.default.createElement("h4", null, label("Evidence", "验证依据")), /* @__PURE__ */ import_react3.default.createElement("p", null, report.evidence)), report.artifacts?.length > 0 && /* @__PURE__ */ import_react3.default.createElement("div", null, /* @__PURE__ */ import_react3.default.createElement("h4", null, label("Artifacts", "交付物")), /* @__PURE__ */ import_react3.default.createElement("ul", null, lines(report.artifacts)))), canReview && !ready && /* @__PURE__ */ import_react3.default.createElement("p", { role: "status" }, label("Incomplete report. Request changes to get the missing result or evidence.", "交付结果或验证依据不完整，请打回补充。")), card.criteria?.length > 0 && /* @__PURE__ */ import_react3.default.createElement("section", { className: "mek-board-detail-section" }, /* @__PURE__ */ import_react3.default.createElement("h3", null, label("Acceptance criteria", "验收要求")), /* @__PURE__ */ import_react3.default.createElement("ul", null, lines(card.criteria))), card.executionSessionId && openSession && /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", onClick: () => openSession(card.executionSessionId) }, label("Open execution conversation", "查看执行会话")), card.pendingAction && !card.external && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mek-board-detail-notice" }, label("A review is still waiting to be confirmed.", "有一项验收操作还没确认完成。")))), /* @__PURE__ */ import_react3.default.createElement("footer", { key: String(returning), className: "mek-board-review-actions" }, returning ? /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", disabled: saving, onClick: () => change(false) }, label("Back", "返回")), /* @__PURE__ */ import_react3.default.createElement("button", { type: "submit", "data-review-action": "return", "data-primary": true, disabled: saving || !feedback.trim() }, label("Send for revision", "打回并继续修改"))) : /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, sourceTask && /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", "data-primary": true, onClick: () => openBotTask(card.targetId, card.sourceId ?? card.id.replace(/^bot:/, ""), true) }, label("Review in Bot", "验收")), card.pendingAction && !card.external && /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", "data-primary": true, disabled: saving, onClick: () => finish(card.pendingAction) }, label("Retry pending action", "重试待确认操作")), canReview && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", "data-review-action": "return", disabled: saving, onClick: () => change(true) }, label("Request changes", "打回")), /* @__PURE__ */ import_react3.default.createElement(
      "button",
      {
        type: "button",
        "data-review-action": "accept",
        "data-primary": true,
        disabled: saving || !ready,
        onClick: () => ready && finish("accept", { humanApproval: true })
      },
      label("Approve", "通过")
    )))))
  );
}

// client/board.jsx
var columns = [
  ["todo", "To do", "待办"],
  ["doing", "In progress", "进行中"],
  ["review", "Review", "待验收"],
  ["done", "Done", "已完成"]
];
var status = (column) => {
  const match = columns.find(([id2]) => id2 === column);
  return match ? label(match[1], match[2]) : "";
};
var lines2 = (value) => value.split("\n").map((item) => item.trim()).filter(Boolean);
var empty = [];
var displayDate = (value) => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString() : "";
function phaseLabel(card) {
  const labels = {
    cancelled: ["Cancelled", "已取消"],
    needs_report: ["Report needed", "待补报告"],
    blocked: ["Blocked", "遇到阻塞"],
    failed: ["Failed", "执行失败"],
    unknown: ["Check outcome", "结果待核对"],
    final_review: ["Final review", "待总验收"],
    needs_decision: ["Decision needed", "等待决策"],
    paused: ["Paused", "已暂停"],
    queued: ["Queued", "等待执行"],
    waiting: ["Waiting on prerequisites", "等待前置任务"],
    waiting_approval: ["Approval needed", "等待授权"],
    waiting_secret: ["Secure input needed", "等待安全凭据"],
    waiting_browser: ["Browser handover", "等待浏览器交接"]
  };
  const value = labels[card.phase];
  return value && label(...value);
}
function useProjects(sessionId, preferred) {
  const pending = (0, import_react4.useRef)();
  const refreshCounts = () => {
    pending.current?.abort();
    const ctl = new AbortController();
    pending.current = ctl;
    void request("projects", sessionId ? { sessionId } : {}, ctl.signal).then((value) => {
      if (ctl.signal.aborted) return;
      setState(value);
      choose((previous) => value.projects.some((item) => item.id === previous) ? previous : value.projectId ?? "");
    }).catch(() => {
      if (!ctl.signal.aborted) setState((previous) => previous && { ...previous, projects: previous.projects.map((item) => ({ ...item, review: null, todo: null })) });
    });
  };
  const [state, setState] = (0, import_react4.useState)(null);
  const [chosen, choose] = (0, import_react4.useState)("");
  const [failure, fail] = (0, import_react4.useState)("");
  const [attempt, retry] = (0, import_react4.useState)(0);
  (0, import_react4.useEffect)(() => {
    const controller = new AbortController();
    setState(null);
    fail("");
    void request("projects", sessionId ? { sessionId } : {}, controller.signal).then((value) => {
      if (controller.signal.aborted) return;
      setState(value);
      choose(value.projects.some((project) => project.id === preferred) ? preferred : value.projectId ?? "");
    }).catch((error) => {
      if (!controller.signal.aborted) fail(error.message);
    });
    return () => {
      controller.abort();
      pending.current?.abort();
    };
  }, [sessionId, preferred, attempt]);
  return { state, chosen, choose, refreshCounts, failure, retry: () => retry((value) => value + 1) };
}
function useBoard(projectId, getEvents) {
  const [snapshot, setSnapshot] = (0, import_react4.useState)(null);
  const [error, setError] = (0, import_react4.useState)("");
  const [saving, setSaving] = (0, import_react4.useState)(false);
  const [reload, setReload] = (0, import_react4.useState)(0);
  const active = (0, import_react4.useRef)("");
  const savingProject = (0, import_react4.useRef)("");
  (0, import_react4.useEffect)(() => {
    active.current = projectId;
    setError("");
    if (!projectId) return void 0;
    const controller = new AbortController();
    const adopt = (board) => {
      if (!controller.signal.aborted) setSnapshot((current) => newestBoard(current, board, projectId));
    };
    const read = () => void request("read", { projectId }, controller.signal).then(adopt).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    read();
    let unsubscribe;
    const events = getEvents();
    if (events?.topicFamilies) {
      const topic = boardTopic(projectId);
      unsubscribe = events.subscribe(topic, (event, data) => {
        if (!controller.signal.aborted) setSnapshot((current) => mergeBoardEvent(current, event, data, projectId));
      });
    }
    return () => {
      controller.abort();
      unsubscribe?.();
      active.current = "";
    };
  }, [projectId, reload, getEvents]);
  const mutate = async (endpoint, fields) => {
    if (!projectId || savingProject.current === projectId) return false;
    savingProject.current = projectId;
    setSaving(true);
    setError("");
    try {
      const result = await request(endpoint, { projectId, ...fields });
      if (active.current !== projectId) return false;
      setSnapshot((current) => newestBoard(current, result, projectId));
      return true;
    } catch (failure) {
      if (active.current === projectId) {
        setError(failure.message);
        if (["pending", "stale", "refused"].includes(failure.code)) {
          void request("read", { projectId }).then((result) => {
            if (active.current === projectId) setSnapshot((current) => newestBoard(current, result, projectId));
          }).catch(() => {
          });
        }
      }
      return false;
    } finally {
      if (savingProject.current === projectId) {
        savingProject.current = "";
        setSaving(false);
      }
    }
  };
  return { snapshot: snapshot?.projectId === projectId ? snapshot : null, error, saving, mutate, refresh: () => setReload((value) => value + 1) };
}
function Expand({ close, children }) {
  const dialogue = (0, import_react4.useRef)(null);
  (0, import_react4.useLayoutEffect)(() => {
    const node = dialogue.current;
    node.showModal();
    return () => node.close();
  }, []);
  return /* @__PURE__ */ import_react4.default.createElement(
    "dialog",
    {
      className: "mek-board-expanded",
      ref: dialogue,
      "aria-label": label("Expanded project board", "展开的项目看板"),
      onCancel: (event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }
    },
    children
  );
}
var actions = {
  create: ["Create card", "创建卡片"],
  edit: ["Edit card", "编辑卡片"],
  submit: ["Submit for review", "提交验收"]
};
function executionLabel(execution, targets, planned = false) {
  const mode = {
    manual: label("Manual", "手动处理"),
    session: planned ? label("New DSH session", "新建 DSH 会话") : label("DSH session", "DSH 会话"),
    bot: label("Bot", "Bot")
  }[execution?.mode] ?? label("Manual", "手动处理");
  if (execution?.mode !== "bot") return mode;
  const target = targets.find((item) => item.id === execution.target);
  const worker = target?.workers?.find((item) => item.id === execution.worker);
  return [
    mode,
    target?.title ?? label("Unavailable target", "目标暂不可用"),
    execution.worker ? worker?.title ?? label("Unavailable worker", "执行者暂不可用") : null
  ].filter(Boolean).join(" · ");
}
function ExecutionSelect({ value, update, targets, inherit: inherit2, defaultExecution, sessionAvailable }) {
  const target = targets.find((item) => item.id === value.target);
  const workerPresent = target?.workers?.some((item) => item.id === value.worker);
  const fieldLabel = inherit2 ? label("Execution", "执行方式") : label("Default execution", "默认执行方式");
  return /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement("label", null, fieldLabel, /* @__PURE__ */ import_react4.default.createElement("select", { value: value.mode, onChange: (event) => update(changeExecution(value, "mode", event.target.value)) }, inherit2 && /* @__PURE__ */ import_react4.default.createElement("option", { value: "inherit" }, label("Project default", "继承项目默认")), /* @__PURE__ */ import_react4.default.createElement("option", { value: "manual" }, label("Manual", "手动处理")), /* @__PURE__ */ import_react4.default.createElement("option", { value: "session", disabled: sessionAvailable === false && value.mode !== "session" }, label("New DSH session", "新建 DSH 会话")), /* @__PURE__ */ import_react4.default.createElement("option", { value: "bot", disabled: !targets.length && value.mode !== "bot" }, label("Bot", "Bot")))), value.mode === "inherit" && /* @__PURE__ */ import_react4.default.createElement("small", { className: "mek-project-board-muted" }, label("Project default", "项目默认"), " · ", executionLabel(defaultExecution, targets, true)), value.mode === "bot" && /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement("label", null, label("Bot or group", "Bot 或群聊"), /* @__PURE__ */ import_react4.default.createElement("select", { required: true, value: value.target ?? "", onChange: (event) => update(changeExecution(value, "target", event.target.value)) }, /* @__PURE__ */ import_react4.default.createElement("option", { value: "" }, label("Select a Bot or group", "选择 Bot 或群聊")), value.target && !target && /* @__PURE__ */ import_react4.default.createElement("option", { value: value.target }, label("Unavailable target", "目标暂不可用")), targets.map((item) => /* @__PURE__ */ import_react4.default.createElement("option", { key: item.id, value: item.id }, item.title)))), (target?.workers?.length > 0 || value.worker) && /* @__PURE__ */ import_react4.default.createElement("label", null, label("Worker", "执行 Bot"), /* @__PURE__ */ import_react4.default.createElement("select", { value: value.worker ?? "", onChange: (event) => update(changeExecution(value, "worker", event.target.value)) }, /* @__PURE__ */ import_react4.default.createElement("option", { value: "" }, label("Default worker", "默认执行者")), value.worker && !workerPresent && /* @__PURE__ */ import_react4.default.createElement("option", { value: value.worker }, label("Unavailable worker", "执行者暂不可用")), target?.workers?.map((item) => /* @__PURE__ */ import_react4.default.createElement("option", { key: item.id, value: item.id }, item.title))))));
}
function BoardSettings({ board, targets, saving, execute, close }) {
  const [value, setValue] = (0, import_react4.useState)(board.defaultExecution ?? { mode: "manual" });
  const [revision] = (0, import_react4.useState)(board.revision);
  const submit = async (event) => {
    event.preventDefault();
    if (await execute("settings", { revision, defaultExecution: value })) close();
  };
  return /* @__PURE__ */ import_react4.default.createElement("form", { className: "mek-project-board-form mek-board-editor", onSubmit: submit, "aria-label": label("Board settings", "看板设置") }, /* @__PURE__ */ import_react4.default.createElement("header", { className: "mek-board-editor-head" }, /* @__PURE__ */ import_react4.default.createElement("h2", null, label("Board settings", "看板设置")), /* @__PURE__ */ import_react4.default.createElement("p", null, label("Cards that inherit this project’s settings use this executor when they start.", "继承项目设置的卡片在开始时使用这里的执行方式。"))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-stack" }, /* @__PURE__ */ import_react4.default.createElement(ExecutionSelect, { value, update: setValue, targets, sessionAvailable: board.sessionAvailable })), /* @__PURE__ */ import_react4.default.createElement("footer", { className: "mek-project-board-actions mek-board-form-footer" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", disabled: saving, onClick: close }, label("Cancel", "取消")), /* @__PURE__ */ import_react4.default.createElement("button", { type: "submit", disabled: saving || !executionReady(value, targets, board.sessionAvailable), "data-primary": true }, label("Save settings", "保存设置"))));
}
function CardForm({ draft, mode, card, cards, targets, defaultExecution, sessionAvailable, sessionId, saving, execute, close }) {
  const edit = mode === "edit" || mode === "create";
  const [saved] = (0, import_react4.useState)(() => draft.read());
  const [execution, setExecution] = (0, import_react4.useState)(() => saved?.execution ?? executionFor(card, defaultExecution).configured);
  const effective = execution.mode === "inherit" ? defaultExecution : execution;
  const requestId = (0, import_react4.useRef)(saved?.requestId);
  const fields = (0, import_react4.useRef)(saved ?? {});
  const keep = (patch) => {
    fields.current = { ...fields.current, ...patch };
    draft.save(fields.current);
  };
  const remember = (event) => {
    const { name, value, type, checked } = event.target;
    if (!name) return;
    if (name === "dependency") keep({ dependencies: new FormData(event.currentTarget).getAll(name) });
    else keep({ [name]: type === "checkbox" ? checked : value });
  };
  const discard = () => {
    draft.clear();
    close();
  };
  const dependencyChoices = cards.filter((item) => item.id !== card?.id && !item.external && (!item.archivedAt || item.column === "done" || card?.dependencies?.includes(item.id)));
  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    let payload;
    if (edit) {
      if (mode === "create" && !requestId.current) {
        requestId.current = crypto.randomUUID();
        keep({ requestId: requestId.current });
      }
      payload = {
        title: String(form.get("title")).trim(),
        instruction: String(form.get("instruction")).trim(),
        criteria: lines2(String(form.get("criteria"))),
        dependencies: form.getAll("dependency"),
        attachments: lines2(String(form.get("attachments"))),
        execution,
        repeat: readRepeat(form),
        ...mode === "create" ? { requestId: requestId.current, ...sessionId ? { sessionId } : {} } : {}
      };
    } else {
      payload = { summary: String(form.get("summary")).trim(), evidence: String(form.get("evidence")).trim(), artifacts: lines2(String(form.get("artifacts"))) };
    }
    if (await execute(mode, { ...card ? { id: card.id, revision: card.revision, botVersion: card.botVersion } : {}, ...payload })) discard();
  };
  const unavailable = edit && !executionReady(execution, targets, sessionAvailable);
  const title = label(...actions[mode]);
  const hasRequirements = Boolean(card?.criteria?.length || card?.attachments?.length || card?.dependencies?.length);
  return /* @__PURE__ */ import_react4.default.createElement("form", { className: "mek-project-board-form mek-board-editor", onChange: remember, onSubmit: submit, "aria-label": title }, /* @__PURE__ */ import_react4.default.createElement("header", { className: "mek-board-editor-head" }, /* @__PURE__ */ import_react4.default.createElement("h2", null, title), saved && /* @__PURE__ */ import_react4.default.createElement("p", null, label("Draft restored", "已恢复草稿")), draft.changed() && /* @__PURE__ */ import_react4.default.createElement("p", { role: "status" }, label("The card changed. Check the new version before continuing.", "卡片已更新，未套用旧草稿，请核对新版本。"))), edit ? /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-stack" }, /* @__PURE__ */ import_react4.default.createElement("label", null, label("Card title", "卡片标题"), /* @__PURE__ */ import_react4.default.createElement("input", { autoFocus: true, className: "mek-board-title-field", name: "title", required: true, maxLength: 240, defaultValue: saved?.title ?? card?.title })), /* @__PURE__ */ import_react4.default.createElement("label", null, label("Instructions", "任务说明"), /* @__PURE__ */ import_react4.default.createElement("textarea", { name: "instruction", rows: 3, defaultValue: saved?.instruction ?? card?.instruction }))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-pair" }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-stack" }, /* @__PURE__ */ import_react4.default.createElement(ExecutionSelect, { value: execution, update: (value) => {
    setExecution(value);
    keep({ execution: value });
  }, targets, defaultExecution, sessionAvailable, inherit: true })), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-stack" }, /* @__PURE__ */ import_react4.default.createElement(RepeatFields, { draft: saved, initial: card?.repeat, canAutoStart: effective.mode !== "manual" && executionReady(effective, targets, sessionAvailable) }))), /* @__PURE__ */ import_react4.default.createElement("details", { className: "mek-board-extra-fields", open: hasRequirements || saved?.criteria || saved?.attachments || saved?.dependencies?.length ? true : void 0 }, /* @__PURE__ */ import_react4.default.createElement("summary", null, label("Acceptance criteria, inputs & prerequisites", "验收要求、材料与前置任务")), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-stack" }, /* @__PURE__ */ import_react4.default.createElement("label", null, label("Acceptance criteria", "验收要求"), /* @__PURE__ */ import_react4.default.createElement(
    "textarea",
    {
      name: "criteria",
      rows: 2,
      defaultValue: saved?.criteria ?? card?.criteria?.join("\n"),
      placeholder: label("One requirement per line", "每行一项要求")
    }
  )), /* @__PURE__ */ import_react4.default.createElement("label", null, label("Input references", "输入引用"), /* @__PURE__ */ import_react4.default.createElement(
    "textarea",
    {
      name: "attachments",
      rows: 2,
      defaultValue: saved?.attachments ?? card?.attachments?.join("\n"),
      placeholder: label("One file path or reference per line", "每行一个文件路径或引用")
    }
  )), dependencyChoices.length > 0 && /* @__PURE__ */ import_react4.default.createElement("fieldset", { className: "mek-board-dependencies" }, /* @__PURE__ */ import_react4.default.createElement("legend", null, label("Prerequisite cards", "前置卡片")), /* @__PURE__ */ import_react4.default.createElement("div", null, dependencyChoices.map((item) => /* @__PURE__ */ import_react4.default.createElement("label", { key: item.id }, /* @__PURE__ */ import_react4.default.createElement(
    "input",
    {
      type: "checkbox",
      name: "dependency",
      value: item.id,
      defaultChecked: (saved?.dependencies ?? card?.dependencies)?.includes(item.id)
    }
  ), /* @__PURE__ */ import_react4.default.createElement("span", null, item.title, item.phase === "cancelled" && label(" (cancelled, remove or replace)", "（已取消，请移除或替换）")))))))), sessionId && mode === "create" && /* @__PURE__ */ import_react4.default.createElement("small", { className: "mek-project-board-muted" }, label("Links to this conversation", "关联当前会话"))) : /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-field-stack" }, /* @__PURE__ */ import_react4.default.createElement("label", null, label("Result summary", "结果摘要"), /* @__PURE__ */ import_react4.default.createElement("textarea", { autoFocus: true, required: true, name: "summary", rows: 3, defaultValue: saved?.summary })), /* @__PURE__ */ import_react4.default.createElement("label", null, label("Evidence reviewed", "验证依据"), /* @__PURE__ */ import_react4.default.createElement("textarea", { required: true, name: "evidence", rows: 3, defaultValue: saved?.evidence })), /* @__PURE__ */ import_react4.default.createElement("label", null, label("Artifacts", "交付物"), /* @__PURE__ */ import_react4.default.createElement("textarea", { name: "artifacts", rows: 2, defaultValue: saved?.artifacts, placeholder: label("One reference per line", "每行一份交付物引用") }))), /* @__PURE__ */ import_react4.default.createElement("footer", { className: "mek-project-board-actions mek-board-form-footer" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", disabled: saving, onClick: discard }, label("Discard draft", "放弃草稿")), /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", disabled: saving, onClick: close }, label("Back", "返回")), /* @__PURE__ */ import_react4.default.createElement("button", { type: "submit", disabled: saving || unavailable, "data-primary": true }, mode === "edit" ? label("Save changes", "保存修改") : title)));
}
function CardHistory({ card }) {
  if (!card.history?.length) return null;
  return /* @__PURE__ */ import_react4.default.createElement("details", { className: "mek-project-board-history" }, /* @__PURE__ */ import_react4.default.createElement("summary", null, label("Card history", "卡片记录"), " · ", card.history.length), /* @__PURE__ */ import_react4.default.createElement("ol", null, [...card.history].reverse().map((entry, index) => /* @__PURE__ */ import_react4.default.createElement("li", { key: entry.id ?? index }, /* @__PURE__ */ import_react4.default.createElement("strong", null, status(entry.column ?? entry.to) || {
    created: label("Created", "新增"),
    edited: label("Edited", "编辑"),
    archived: label("Archived", "归档"),
    cancelled: label("Cancelled", "已取消"),
    repeated: label("Created next occurrence", "已生成下一期"),
    "repeat-stopped": label("Stopped repeating", "已停止重复"),
    "repeat-paused": label("Repeat paused", "重复已暂停"),
    "auto-start-failed": label("Automatic start failed", "自动开始失败"),
    started: label("Started", "开工"),
    submitted: label("Submitted", "提交"),
    returned: label("Returned", "打回"),
    accepted: label("Accepted", "验收")
  }[entry.event ?? entry.kind ?? entry.type] || label("Activity", "任务动态")), entry.at && /* @__PURE__ */ import_react4.default.createElement("time", null, displayDate(entry.at)), (typeof entry.detail === "string" ? entry.detail : entry.detail?.summary) && /* @__PURE__ */ import_react4.default.createElement("p", null, typeof entry.detail === "string" ? entry.detail : entry.detail.summary), entry.detail?.evidence && /* @__PURE__ */ import_react4.default.createElement("p", null, entry.detail.evidence)))));
}
function CardQuestion({ card, saving, execute }) {
  const [answer, setAnswer] = (0, import_react4.useState)("");
  const decision = card.decision;
  return /* @__PURE__ */ import_react4.default.createElement("form", { className: "mek-project-board-form", onSubmit: (event) => {
    event.preventDefault();
    void execute("answer", { id: card.id, revision: card.revision, decisionId: decision.id, botVersion: card.botVersion, answer: answer.trim() });
  } }, /* @__PURE__ */ import_react4.default.createElement("strong", null, decision.question), decision.detail && /* @__PURE__ */ import_react4.default.createElement("p", null, decision.detail), decision.options?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-project-board-actions" }, decision.options.map((item, index) => {
    const option = typeof item === "string" ? item : item.label;
    return option && /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", key: index, onClick: () => setAnswer(option) }, option);
  })), /* @__PURE__ */ import_react4.default.createElement("label", null, label("Your answer", "你的回复"), /* @__PURE__ */ import_react4.default.createElement("textarea", { required: true, value: answer, rows: 2, onChange: (event) => setAnswer(event.target.value) })), /* @__PURE__ */ import_react4.default.createElement("button", { type: "submit", disabled: saving || !answer.trim(), "data-primary": true }, label("Send answer", "发送回复")));
}
function CardDetails({ draftFor, projectId, review, card, cards, targets, defaultExecution, sessionAvailable, saving, execute, openSession, openBotTask, select, back, fromHistory }) {
  const [editing, setEditing] = (0, import_react4.useState)(() => {
    const mode = card.column === "todo" ? "edit" : card.column === "doing" ? "submit" : null;
    return mode && draftFor(projectId, mode, card).read() ? { mode, card } : null;
  });
  const action = (mode, primary = false) => /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      disabled: saving,
      "data-primary": primary || void 0,
      onClick: () => setEditing({ mode, card })
    },
    label(...actions[mode])
  );
  const dependencies = card.dependencies?.flatMap((id2) => cards.find((item) => item.id === id2) ?? []);
  const external = card.external === true;
  const canChange = !external && !card.archivedAt && !card.pendingAction && !editing;
  const { configured, effective } = executionFor(card, defaultExecution);
  const move = (endpoint) => void execute(endpoint, {
    id: card.id,
    revision: card.revision,
    ...endpoint === "start" && !card.pendingAction ? { expectedExecution: effective } : {}
  });
  const startBlocked = !executionReady(effective, targets, sessionAvailable);
  const sourceSession = card.originSessionId ?? card.sessionId;
  const target = external ? card.targetId : card.bot?.target;
  const sourceTask = target && (external || card.bot?.id && phaseLabel(card)) && openBotTask;
  const executor2 = executionLabel(effective, targets, card.column === "todo");
  const report = card.report;
  return /* @__PURE__ */ import_react4.default.createElement("article", { className: "mek-project-board-detail", "data-board-detail": card.id }, /* @__PURE__ */ import_react4.default.createElement("header", { className: "mek-board-detail-heading" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mek-board-detail-back", onClick: back }, /* @__PURE__ */ import_react4.default.createElement("span", { "aria-hidden": "true" }, "←"), " ", fromHistory ? label("Back to completed cards", "返回已完成卡片") : label("Back to board", "返回看板")), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-detail-state" }, /* @__PURE__ */ import_react4.default.createElement("span", { "data-column": card.column }, phaseLabel(card) || status(card.column)), card.archivedAt && /* @__PURE__ */ import_react4.default.createElement("span", null, label("Archived", "已归档"))), /* @__PURE__ */ import_react4.default.createElement("h2", { tabIndex: -1 }, card.title), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-detail-owner" }, /* @__PURE__ */ import_react4.default.createElement("span", null, label("Execution", "执行方式")), /* @__PURE__ */ import_react4.default.createElement("strong", null, executor2), !external && configured.mode === "inherit" && /* @__PURE__ */ import_react4.default.createElement("span", null, "· ", label("Project default", "项目默认"))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-project-board-actions mek-board-detail-controls" }, sourceTask && /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      "data-primary": true,
      "aria-label": label("Open Bot tasks", "查看 Bot 任务"),
      onClick: () => openBotTask(target, card.bot?.id ?? card.sourceId ?? card.id.replace(/^bot:/, ""))
    },
    label("Open task in Bot", "在 Bot 中打开任务"),
    " ",
    /* @__PURE__ */ import_react4.default.createElement("span", { "aria-hidden": "true" }, "↗")
  ), card.pendingAction && !external && /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "data-primary": true, disabled: saving, onClick: () => move(card.pendingAction) }, label("Retry pending action", "重试待确认操作")), canChange && card.column === "todo" && /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", disabled: saving || startBlocked || card.blockedBy?.length > 0, "data-primary": true, onClick: () => move("start") }, label("Start", "开始")), action("edit")), canChange && card.column === "doing" && effective.mode !== "bot" && action("submit", true), canChange && card.column === "review" && /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "data-primary": true, disabled: saving, onClick: review }, label("Review result", "验收结果")), card.executionSessionId && /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mek-board-detail-link", onClick: () => openSession(card.executionSessionId) }, label("Open execution conversation", "查看执行会话"), " ", /* @__PURE__ */ import_react4.default.createElement("span", { "aria-hidden": "true" }, "↗")), sourceSession && sourceSession !== card.executionSessionId && /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mek-board-detail-link", onClick: () => openSession(sourceSession) }, label("Open source conversation", "查看原会话"), " ", /* @__PURE__ */ import_react4.default.createElement("span", { "aria-hidden": "true" }, "↗"))), canChange && card.column === "todo" && card.blockedBy?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("p", { className: "mek-board-detail-notice" }, dependencies?.some((item) => item.phase === "cancelled") ? label("Edit the card to remove or replace cancelled prerequisites", "请编辑卡片，移除或替换已取消的前置任务") : label("Waiting for prerequisites", "等待前置任务"), " · ", card.blockedBy.map((item) => item.title).join("、")), canChange && card.column === "todo" && startBlocked && /* @__PURE__ */ import_react4.default.createElement("p", { className: "mek-board-detail-notice" }, label("Choose an available executor to start this card.", "请编辑卡片，选择可用的执行方式。"))), editing && /* @__PURE__ */ import_react4.default.createElement(
    CardForm,
    {
      draft: draftFor(projectId, editing.mode, editing.card),
      key: editing.mode,
      mode: editing.mode,
      card: editing.card,
      cards,
      targets,
      defaultExecution,
      sessionAvailable,
      saving,
      execute,
      close: () => setEditing(null)
    }
  ), card.decision && !external && !card.pendingAction && /* @__PURE__ */ import_react4.default.createElement(CardQuestion, { key: card.decision.id, card, saving, execute }), report && (report.summary || report.evidence || report.artifacts?.length > 0) && /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-detail-section mek-board-detail-result" }, /* @__PURE__ */ import_react4.default.createElement("h3", null, label("Result", "交付结果")), report.summary && /* @__PURE__ */ import_react4.default.createElement("p", null, report.summary), report.evidence && /* @__PURE__ */ import_react4.default.createElement("div", null, /* @__PURE__ */ import_react4.default.createElement("h4", null, label("Evidence", "验证依据")), /* @__PURE__ */ import_react4.default.createElement("p", null, report.evidence)), report.artifacts?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("div", null, /* @__PURE__ */ import_react4.default.createElement("h4", null, label("Artifacts", "交付物")), /* @__PURE__ */ import_react4.default.createElement("ul", null, report.artifacts.map((item, index) => /* @__PURE__ */ import_react4.default.createElement("li", { key: index }, typeof item === "string" ? item : item.label ?? item.path))))), (card.checks ?? report?.checks)?.map((check, i) => /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-detail-section", key: i }, /* @__PURE__ */ import_react4.default.createElement("h3", null, check.criterion), /* @__PURE__ */ import_react4.default.createElement("p", null, check.evidence))), card.instruction && card.instruction !== card.title && /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-detail-section" }, /* @__PURE__ */ import_react4.default.createElement("h3", null, label("Instructions", "任务说明")), /* @__PURE__ */ import_react4.default.createElement("p", null, card.instruction)), card.criteria?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-detail-section" }, /* @__PURE__ */ import_react4.default.createElement("h3", null, label("Acceptance criteria", "验收要求")), /* @__PURE__ */ import_react4.default.createElement("ul", null, card.criteria.map((item, index) => /* @__PURE__ */ import_react4.default.createElement("li", { key: index }, item)))), dependencies?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-detail-section" }, /* @__PURE__ */ import_react4.default.createElement("h3", null, label("Prerequisites", "前置任务")), /* @__PURE__ */ import_react4.default.createElement("ul", null, dependencies.map((item) => /* @__PURE__ */ import_react4.default.createElement("li", { key: item.id }, item.title, " · ", phaseLabel(item) || status(item.column))))), card.attachments?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-detail-section" }, /* @__PURE__ */ import_react4.default.createElement("h3", null, label("Inputs", "输入引用")), /* @__PURE__ */ import_react4.default.createElement("ul", null, card.attachments.map((item) => /* @__PURE__ */ import_react4.default.createElement("li", { key: item }, item)))), /* @__PURE__ */ import_react4.default.createElement(RepeatDetails, { card, select, saving, stop: () => move("stop-repeat") }), /* @__PURE__ */ import_react4.default.createElement(CardHistory, { card }), canChange && ["todo", "done"].includes(card.column) && /* @__PURE__ */ import_react4.default.createElement("footer", { className: "mek-board-detail-footer" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mek-board-detail-link", disabled: saving, onClick: () => move("archive") }, card.repeat ? label("Archive and stop repeating", "归档并停止重复") : label("Archive", "归档"))));
}
function Card({ item, select, selected, draggable, drag, drop, endDrag, shift, busy, start, startBlocked, execution, popup }) {
  const attention = phaseLabel(item) || (item.waitForUser || item.decision ? label("Needs your answer", "等你回复") : item.blockedBy?.length ? label("Waiting on prerequisites", "等待前置任务") : "");
  return /* @__PURE__ */ import_react4.default.createElement(
    "article",
    {
      className: "mek-project-board-card",
      "data-board-card": item.id,
      "data-selected": selected || void 0,
      draggable,
      onDragStart: draggable ? (event) => drag(event, item.id) : void 0,
      onDragEnd: endDrag,
      onDragOver: draggable ? (event) => event.preventDefault() : void 0,
      onDrop: draggable ? drop : void 0
    },
    /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mek-project-board-card-title", "aria-current": selected || void 0, "aria-haspopup": popup ? "dialog" : void 0, onClick: select }, item.title),
    /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-card-meta" }, attention && /* @__PURE__ */ import_react4.default.createElement("small", { className: "mek-board-attention" }, attention), execution && /* @__PURE__ */ import_react4.default.createElement("small", null, execution), item.repeat && /* @__PURE__ */ import_react4.default.createElement("small", null, repeatLabel(item.repeat))),
    draggable && /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-project-board-actions" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", disabled: busy || startBlocked || item.blockedBy?.length > 0, onClick: start }, label("Start", "开始")), shift && /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "aria-label": label("Move earlier", "向前移动"), disabled: !shift.earlier || busy, onClick: () => shift.move(-1) }, "↑"), /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "aria-label": label("Move later", "向后移动"), disabled: !shift.later || busy, onClick: () => shift.move(1) }, "↓")))
  );
}
var toolPaths = {
  settings: "M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  collapse: "M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5",
  refresh: "M20 7v5h-5M4.8 9a7.5 7.5 0 0 1 12.6-3L20 9M4 17v-5h5m10.2 3a7.5 7.5 0 0 1-12.6 3L4 15"
};
function ToolButton({ name, icon, onClick, pressed }) {
  return /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mek-board-tool", "aria-label": name, title: name, "aria-expanded": pressed, onClick }, /* @__PURE__ */ import_react4.default.createElement("svg", { "aria-hidden": "true", width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react4.default.createElement("path", { d: toolPaths[icon] })));
}
var donePreviewSize = 6;
function recentTime(card) {
  const raw = card.acceptedAt ?? card.history?.findLast((event) => event.event === "accepted")?.at ?? card.updatedAt ?? card.createdAt;
  return (typeof raw === "number" ? raw : Date.parse(raw)) || 0;
}
function ProjectCards({ draftFor, data, initialCardId, sessionId, tools, openSession, openBotTask, renderTimeline, projectPicker, expanded, expand }) {
  const { error, saving, mutate, refresh } = tools;
  const initialCard = data.cards?.find((item) => item.id === initialCardId);
  const [active, select] = (0, import_react4.useState)(() => initialCard && !opensReviewDialog(initialCard) ? initialCard.id : "");
  const [reviewId, setReviewId] = (0, import_react4.useState)(() => opensReviewDialog(initialCard) ? initialCard.id : "");
  const [form, setForm] = (0, import_react4.useState)("");
  const [includeArchived, toggleArchived] = (0, import_react4.useState)(false);
  const [needsMe, toggleNeedsMe] = (0, import_react4.useState)(false);
  const [query, setQuery] = (0, import_react4.useState)("");
  const [historyOpen, setHistoryOpen] = (0, import_react4.useState)(false);
  const [historyQuery, setHistoryQuery] = (0, import_react4.useState)("");
  const [historyPage, setHistoryPage] = (0, import_react4.useState)(0);
  const historyOrigin = (0, import_react4.useRef)("");
  const historyButton = (0, import_react4.useRef)(null);
  const beforeHistory = (0, import_react4.useRef)(null);
  const dragged = (0, import_react4.useRef)("");
  const root = (0, import_react4.useRef)(null);
  const inspector = (0, import_react4.useRef)(null);
  const returnTo = (0, import_react4.useRef)(null);
  const cards = data.cards ?? empty;
  const targets = data.botTargets ?? empty;
  const defaultExecution = data.defaultExecution ?? { mode: "manual" };
  const sessionAvailable = data.sessionAvailable !== false;
  const selected = cards.find((item) => item.id === active);
  const reviewCard = cards.find((item) => item.id === reviewId);
  const backlog = cards.filter((card) => card.column === "todo" && !card.archivedAt && !card.external && !card.pendingAction);
  const scroller = () => root.current?.closest(".mek-board-expanded, .mek-project-board");
  const openCard = (id2, fromList = false) => {
    if (fromList) {
      historyOrigin.current = "";
      returnTo.current = { id: id2, scroll: scroller()?.scrollTop ?? 0 };
    }
    select(id2);
  };
  (0, import_react4.useLayoutEffect)(() => {
    if (historyOpen || !active || !inspector.current) return;
    inspector.current.scrollTop = 0;
    inspector.current.focus({ preventScroll: true });
    const list = root.current.querySelector(".mek-board-list");
    const panel = scroller();
    if (panel && (!list?.getClientRects().length || inspector.current.getBoundingClientRect().top < panel.getBoundingClientRect().top)) panel.scrollTo(0, 0);
  }, [active, expanded, historyOpen]);
  const back = () => {
    select("");
    if (historyOrigin.current) {
      setHistoryOpen(true);
      return;
    }
    const target = returnTo.current;
    requestAnimationFrame(() => {
      if (target) scroller()?.scrollTo(0, target.scroll);
      const card = target && root.current?.querySelector(`[data-board-card="${CSS.escape(target.id)}"] .mek-project-board-card-title`);
      const destination = card ?? root.current?.querySelector("input[type=search]");
      destination?.focus({ preventScroll: true });
    });
  };
  const reorder = (id2, destination) => {
    const index = backlog.findIndex((item) => item.id === id2);
    if (saving || index < 0 || destination < 0 || destination >= backlog.length || index === destination) return;
    const ids = backlog.map((item) => item.id);
    ids.splice(destination, 0, ...ids.splice(index, 1));
    void mutate("reorder", { revision: data.revision, ids });
  };
  const openCount = cards.filter((card) => !card.archivedAt && card.column !== "done").length;
  const completed = (0, import_react4.useMemo)(() => cards.filter((card) => !card.archivedAt && card.column === "done").sort((a, b) => recentTime(b) - recentTime(a)), [cards]);
  const doneCount = completed.length;
  const openHistory = () => {
    beforeHistory.current = { active, scroll: scroller()?.scrollTop ?? 0 };
    historyOrigin.current = "";
    setHistoryQuery(query);
    setHistoryPage(0);
    setHistoryOpen(true);
  };
  const closeHistory = () => {
    historyOrigin.current = "";
    setHistoryOpen(false);
    const previous = beforeHistory.current;
    select(cards.some((card) => card.id === previous?.active) ? previous.active : "");
    requestAnimationFrame(() => {
      if (previous) scroller()?.scrollTo(0, previous.scroll);
      const trigger = historyButton.current ?? root.current?.querySelector("input[type=search]");
      trigger?.focus({ preventScroll: true });
    });
  };
  const queryText = query.trim().toLocaleLowerCase();
  const matches = cards.filter((item) => (!queryText || item.title.toLocaleLowerCase().includes(queryText)) && (!needsMe || item.needsAttention || item.waitForUser || item.decision || item.column === "review"));
  const archived = matches.filter((item) => item.archivedAt);
  const live = matches.filter((item) => !item.archivedAt);
  const noMatches = Boolean(queryText || needsMe) && !live.length && !(includeArchived && archived.length);
  const renderCard = (item) => {
    const index = backlog.indexOf(item);
    const { effective } = executionFor(item, defaultExecution);
    const executor2 = effective.mode === "manual" && item.column === "done" ? "" : executionLabel(effective, targets, item.column === "todo");
    const review = opensReviewDialog(item);
    return /* @__PURE__ */ import_react4.default.createElement(
      Card,
      {
        key: item.id,
        item,
        busy: saving,
        selected: item.id === active,
        popup: review,
        execution: executor2,
        select: () => review ? setReviewId(item.id) : openCard(item.id, true),
        draggable: index >= 0,
        startBlocked: !executionReady(effective, targets, sessionAvailable),
        start: () => void mutate("start", { id: item.id, revision: item.revision, expectedExecution: effective }),
        shift: index >= 0 && backlog.length > 1 ? { earlier: index > 0, later: index + 1 < backlog.length, move: (delta) => reorder(item.id, index + delta) } : null,
        drag: (event, id2) => {
          dragged.current = id2;
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", id2);
        },
        endDrag: () => {
          dragged.current = "";
        },
        drop: (event) => {
          event.preventDefault();
          if (dragged.current) reorder(dragged.current, index);
          dragged.current = "";
        }
      }
    );
  };
  const body = /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-project-board-content", ref: root, "data-detail": Boolean(selected) || void 0 }, /* @__PURE__ */ import_react4.default.createElement("header", { className: "mek-board-head" }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-project-identity" }, projectPicker, /* @__PURE__ */ import_react4.default.createElement("p", { className: "mek-board-project-summary" }, label(
    `${openCount} open · ${doneCount} completed`,
    `${openCount} 项未完成 · ${doneCount} 项已完成`
  ))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-tools" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "data-primary": true, onClick: () => {
    select("");
    setForm("create");
  } }, /* @__PURE__ */ import_react4.default.createElement("span", { "aria-hidden": "true" }, "＋ "), label("New card", "新建卡片")), /* @__PURE__ */ import_react4.default.createElement(ToolButton, { icon: "settings", name: label("Board settings", "看板设置"), pressed: form === "settings", onClick: () => {
    select("");
    setForm(form === "settings" ? "" : "settings");
  } }), /* @__PURE__ */ import_react4.default.createElement(ToolButton, { icon: expanded ? "collapse" : "expand", name: expanded ? label("Close expanded board", "收起看板") : label("Expand board", "展开看板"), onClick: () => expand(!expanded) }), /* @__PURE__ */ import_react4.default.createElement(ToolButton, { icon: "refresh", name: label("Refresh", "刷新"), onClick: refresh }))), error && /* @__PURE__ */ import_react4.default.createElement("p", { role: "alert", className: "mek-project-board-error" }, error), form === "settings" ? /* @__PURE__ */ import_react4.default.createElement(BoardSettings, { board: data, targets, saving, execute: mutate, close: () => setForm("") }) : form === "create" ? /* @__PURE__ */ import_react4.default.createElement(CardForm, { draft: draftFor(data.projectId, "create", void 0, sessionId), mode: "create", cards, targets, defaultExecution, sessionAvailable, sessionId, saving, execute: mutate, close: () => setForm("") }) : /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-filters" }, /* @__PURE__ */ import_react4.default.createElement(
    "input",
    {
      type: "search",
      "aria-label": label("Find a card", "查找卡片"),
      placeholder: label("Find a card", "查找卡片"),
      value: query,
      onChange: (event) => setQuery(event.target.value)
    }
  ), /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "aria-pressed": needsMe, onClick: () => toggleNeedsMe(!needsMe) }, label("Needs me", "需要我")), cards.some((item) => item.archivedAt) && /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "aria-pressed": includeArchived, onClick: () => toggleArchived(!includeArchived) }, label("Archived", "已归档"))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-workspace", "data-selected": Boolean(selected) }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-list" }, noMatches ? /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-empty", role: "status" }, label("No matching cards", "没有符合条件的卡片"), " ", /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", onClick: () => {
    setQuery("");
    toggleNeedsMe(false);
  } }, label("Clear filters", "清除筛选"))) : /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-project-board-columns" }, columns.map(([id2, en, zh]) => {
    const items = live.filter((item) => item.column === id2);
    if (id2 === "done") items.sort((a, b) => recentTime(b) - recentTime(a));
    return /* @__PURE__ */ import_react4.default.createElement("section", { "aria-label": label(en, zh), "data-board-column": id2, key: id2 }, /* @__PURE__ */ import_react4.default.createElement("h2", null, /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-lane-title" }, label(en, zh)), " ", /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-count" }, items.length)), (id2 === "done" ? items.slice(0, donePreviewSize) : items).map(renderCard), !items.length && /* @__PURE__ */ import_react4.default.createElement("p", { className: "mek-board-empty" }, label("No cards", "暂无卡片")), id2 === "done" && items.length > donePreviewSize && /* @__PURE__ */ import_react4.default.createElement("button", { ref: historyButton, className: "mek-board-more", type: "button", "aria-haspopup": "dialog", onClick: openHistory }, label(`View all ${doneCount} completed cards`, `查看全部 ${doneCount} 张`)));
  })), includeArchived && /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-project-board-archived" }, /* @__PURE__ */ import_react4.default.createElement("h2", null, label("Archived cards", "已归档卡片"), " · ", archived.length), archived.map(renderCard)), renderTimeline?.(data)), selected && /* @__PURE__ */ import_react4.default.createElement("aside", { className: "mek-board-inspector", ref: inspector, tabIndex: -1, "aria-label": label("Card details", "卡片详情") }, /* @__PURE__ */ import_react4.default.createElement(
    CardDetails,
    {
      draftFor,
      projectId: data.projectId,
      review: () => setReviewId(selected.id),
      key: selected.id,
      card: selected,
      cards,
      targets,
      defaultExecution,
      sessionAvailable,
      saving,
      execute: mutate,
      openSession,
      openBotTask,
      select: openCard,
      back,
      fromHistory: Boolean(historyOrigin.current)
    }
  )))), opensReviewDialog(reviewCard) && /* @__PURE__ */ import_react4.default.createElement(
    ReviewDialog,
    {
      draft: draftFor(data.projectId, "review", reviewCard),
      key: JSON.stringify([reviewCard.id, reviewCard.botVersion, reviewCard.revision]),
      card: reviewCard,
      saving,
      error,
      execute: mutate,
      close: () => setReviewId(""),
      openSession,
      openBotTask
    }
  ), historyOpen && /* @__PURE__ */ import_react4.default.createElement(
    CompletedCards,
    {
      cards: completed,
      targets,
      defaultExecution,
      query: historyQuery,
      setQuery: setHistoryQuery,
      page: historyPage,
      setPage: setHistoryPage,
      returnId: historyOrigin.current,
      close: closeHistory,
      select: (id2) => {
        historyOrigin.current = id2;
        setHistoryOpen(false);
        select(id2);
      }
    }
  ));
  return expanded ? /* @__PURE__ */ import_react4.default.createElement(Expand, { close: () => expand(false) }, body) : body;
}
var knownCount = (value) => Number.isInteger(value) && value >= 0 ? value : null;
var projectCount = (project, snapshot) => snapshot?.projectId === project.id ? columnCounts(snapshot.cards) : { review: knownCount(project.review), todo: knownCount(project.todo) };
var countText = (counts) => counts.review === null || counts.todo === null ? "—" : `${counts.review}/${counts.todo}`;
var projectMark = (title) => Array.from(title.trim())[0]?.toLocaleUpperCase() || "·";
function ProjectPicker({ listData, getEvents, chosen, snapshot, onChoose, refreshCounts }) {
  const [open, setOpen] = (0, import_react4.useState)(false);
  const [live, setLive] = (0, import_react4.useState)(null);
  const projects = (0, import_react4.useMemo)(() => projectCounts(listData, live), [listData, live]);
  const root = (0, import_react4.useRef)(null);
  const list = (0, import_react4.useRef)(null);
  const trigger = (0, import_react4.useRef)(null);
  const listId = (0, import_react4.useId)();
  const legendId = (0, import_react4.useId)();
  const current = projects.find((project) => project.id === chosen);
  (0, import_react4.useEffect)(() => {
    if (!open) {
      setLive(null);
      return;
    }
    const events = getEvents();
    if (events?.version !== 1 || !events.topicFamilies) return;
    return events.subscribe("mek.board.counts", (event, data) => {
      if (event === "counts") setLive(data);
      else if (event === "lost" || event === "unavailable") setLive({ counts: [] });
    });
  }, [open, getEvents]);
  (0, import_react4.useEffect)(() => {
    if (!open) return void 0;
    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  (0, import_react4.useLayoutEffect)(() => {
    if (!open) return;
    const options = list.current?.querySelectorAll("[role=option]") ?? [];
    const selected = [...options].find((option) => option.getAttribute("aria-selected") === "true") ?? options[0];
    selected?.focus();
  }, [open]);
  const choose = (id2) => {
    onChoose(id2);
    setOpen(false);
    trigger.current?.focus();
  };
  const onListKey = (event) => {
    const options = [...list.current?.querySelectorAll("[role=option]") ?? []];
    const index = options.indexOf(document.activeElement);
    const last = options.length - 1;
    let next = -1;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = index < 0 ? 0 : Math.min(last, index + 1);
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = index < 0 ? last : Math.max(0, index - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    } else if ((event.key === "Enter" || event.key === " ") && index >= 0) {
      event.preventDefault();
      choose(options[index].dataset.projectId);
      return;
    } else return;
    event.preventDefault();
    options[next]?.focus();
  };
  return /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-project-board-project", ref: root }, /* @__PURE__ */ import_react4.default.createElement("span", null, label("Project", "项目")), /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      ref: trigger,
      type: "button",
      className: "mek-board-project-trigger",
      "aria-haspopup": "listbox",
      "aria-expanded": open,
      "aria-controls": listId,
      disabled: !projects.length,
      onClick: () => {
        if (!open) refreshCounts();
        setOpen((value) => !value);
      }
    },
    /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-project-trigger-name" }, current?.title || label("Select a project", "选择项目"))
  ), open && projects.length > 0 && /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-project-pop" }, /* @__PURE__ */ import_react4.default.createElement("p", { className: "mek-board-project-caption", id: legendId }, label("Review / to do", "审核 / 待办")), /* @__PURE__ */ import_react4.default.createElement("div", { ref: list, className: "mek-board-project-grid", role: "listbox", id: listId, "aria-labelledby": legendId, onKeyDown: onListKey }, projects.map((project) => {
    const counts = projectCount(project, snapshot);
    const selected = project.id === chosen;
    const spoken = counts.review === null || counts.todo === null ? label(`${project.title}, counts unavailable`, `${project.title}，数量暂不可用`) : label(`${project.title}, ${counts.review} to review, ${counts.todo} to do`, `${project.title}，审核 ${counts.review}，待办 ${counts.todo}`);
    return /* @__PURE__ */ import_react4.default.createElement(
      "button",
      {
        key: project.id,
        type: "button",
        role: "option",
        "data-project-id": project.id,
        "aria-selected": selected,
        className: "mek-board-project-card",
        title: project.title,
        "aria-label": spoken,
        onClick: () => choose(project.id)
      },
      /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-project-mark", "aria-hidden": "true" }, projectMark(project.title)),
      /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-project-copy" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-project-title" }, project.title), /* @__PURE__ */ import_react4.default.createElement("span", { className: "mek-board-project-count" }, countText(counts)))
    );
  }))));
}
function BoardPanel({ draftFor, sessionId, projectId, cardId, getEvents, openSession, openBotTask, renderTimeline }) {
  const projects = useProjects(sessionId, projectId);
  const board = useBoard(projects.chosen, getEvents);
  const [expanded, expand] = (0, import_react4.useState)(false);
  const projectPicker = projects.state && /* @__PURE__ */ import_react4.default.createElement(ProjectPicker, { listData: projects.state, getEvents, chosen: projects.chosen, snapshot: board.snapshot, onChoose: projects.choose, refreshCounts: projects.refreshCounts });
  const content = /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, projects.failure && /* @__PURE__ */ import_react4.default.createElement("p", { role: "alert" }, projects.failure, " ", /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", onClick: projects.retry }, label("Retry", "重试"))), projects.state ? /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, !board.snapshot && projectPicker, !projects.chosen && /* @__PURE__ */ import_react4.default.createElement("p", { className: "mek-project-board-muted" }, projects.state.projects.length ? label("Select a project to open its board.", "选择一个项目打开看板。") : label("Create a workspace in DSH to use its project board.", "请先在 DSH 中创建工作区，再使用项目看板。")), projects.chosen && !board.snapshot && (board.error ? /* @__PURE__ */ import_react4.default.createElement("p", { role: "alert" }, board.error, " ", /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", onClick: board.refresh }, label("Retry", "重试"))) : /* @__PURE__ */ import_react4.default.createElement("p", { role: "status" }, label("Loading board…", "正在加载看板…"))), board.snapshot && /* @__PURE__ */ import_react4.default.createElement(
    ProjectCards,
    {
      draftFor,
      initialCardId: projects.chosen === projectId ? cardId : void 0,
      key: projects.chosen,
      data: board.snapshot,
      sessionId: projects.state.projectId === projects.chosen ? sessionId : void 0,
      tools: { ...board, refresh() {
        board.refresh();
        projects.refreshCounts();
      } },
      projectPicker,
      expanded,
      expand,
      openSession,
      openBotTask,
      renderTimeline
    }
  )) : !projects.failure && /* @__PURE__ */ import_react4.default.createElement("p", { role: "status" }, label("Loading projects…", "正在加载项目…")));
  return /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-project-board", "aria-label": label("Project board", "项目看板") }, /* @__PURE__ */ import_react4.default.createElement("style", null, styles + detailStyles + formStyles), content);
}

// client/drawer.jsx
var import_react5 = __toESM(require("react"), 1);
var defaultWidth = 424;
var storageKey = () => "mek.board.drawerWidth:" + new URL(".", document.baseURI).pathname;
function readWidth() {
  try {
    const saved = Number(localStorage.getItem(storageKey()));
    if (Number.isFinite(saved) && saved > 0) return saved;
  } catch {
  }
  return defaultWidth;
}
function saveWidth(width) {
  try {
    localStorage.setItem(storageKey(), String(width));
  } catch {
  }
}
function BoardDrawer({ close, children }) {
  const ref = (0, import_react5.useRef)(null);
  const drag = (0, import_react5.useRef)(null);
  const [preferred, setPreferred] = (0, import_react5.useState)(readWidth);
  const [maximum, setMaximum] = (0, import_react5.useState)(() => document.documentElement.clientWidth);
  const minimum = Math.min(320, maximum);
  const clamp = (value) => Math.min(maximum, Math.max(minimum, Math.round(value)));
  const width = clamp(preferred);
  (0, import_react5.useLayoutEffect)(() => {
    const node = ref.current;
    node.showModal();
    const update = () => setMaximum(document.documentElement.clientWidth);
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      node.close();
    };
  }, []);
  function begin(event) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, width, preferred };
  }
  function resize(event, finish = false) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    const next = clamp(start.width + start.x - event.clientX);
    setPreferred(next === start.width ? start.preferred : next);
    if (finish) {
      drag.current = null;
      if (next !== start.width) saveWidth(next);
    }
  }
  function cancel(event) {
    if (drag.current?.id !== event.pointerId) return;
    setPreferred(drag.current.preferred);
    drag.current = null;
  }
  function keyDown(event) {
    const widths = { ArrowLeft: width + 32, ArrowRight: width - 32, Home: minimum, End: maximum };
    if (!Object.hasOwn(widths, event.key)) return;
    event.preventDefault();
    const next = clamp(widths[event.key]);
    setPreferred(next);
    saveWidth(next);
  }
  return /* @__PURE__ */ import_react5.default.createElement(
    "dialog",
    {
      className: "mek-board-drawer",
      ref,
      style: { width },
      "aria-label": label("Project board drawer", "项目看板抽屉"),
      onCancel: (event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }
    },
    /* @__PURE__ */ import_react5.default.createElement("style", null, styles),
    /* @__PURE__ */ import_react5.default.createElement("header", null, /* @__PURE__ */ import_react5.default.createElement("strong", null, label("Project board", "项目看板")), /* @__PURE__ */ import_react5.default.createElement("button", { type: "button", onClick: close, "aria-label": label("Close project board", "关闭项目看板") }, "×")),
    /* @__PURE__ */ import_react5.default.createElement(
      "div",
      {
        className: "mek-board-drawer-grip",
        role: "separator",
        tabIndex: 0,
        "aria-orientation": "vertical",
        "aria-label": label("Resize project board", "调整看板宽度"),
        title: label("Drag to resize the board", "拖动调整看板宽度"),
        "aria-valuemin": minimum,
        "aria-valuemax": maximum,
        "aria-valuenow": width,
        onPointerDown: begin,
        onPointerMove: (event) => resize(event),
        onPointerUp: (event) => resize(event, true),
        onLostPointerCapture: cancel,
        onPointerCancel: cancel,
        onKeyDown: keyDown
      }
    ),
    children
  );
}

// client/timeline.jsx
var import_react6 = __toESM(require("react"), 1);
var empty2 = {};
function useStore(store) {
  const subscribe = (0, import_react6.useCallback)((listener) => store ? store.subscribe(listener) : () => {
  }, [store]);
  const snapshot = (0, import_react6.useCallback)(() => store ? store.getSnapshot() : empty2, [store]);
  return (0, import_react6.useSyncExternalStore)(subscribe, snapshot);
}
function useTimeline(sessions, id2, attempt) {
  const [result, setResult] = (0, import_react6.useState)(null);
  (0, import_react6.useEffect)(() => {
    if (!id2) return;
    const controller = new AbortController();
    let ref, stopSession, stopTimeline;
    const publish = (view) => {
      if (!controller.signal.aborted) setResult({ id: id2, attempt, view });
    };
    try {
      ref = sessions.retain(id2, { source: "mekProjectBoard", signal: controller.signal });
      void ref.ready.then(({ session }) => {
        if (controller.signal.aborted) return;
        const projection = session.projections.faceOf("timeline");
        const update = () => {
          const { removed, openState } = session.getSnapshot();
          const current = projection.getSnapshot();
          if (!removed && Array.isArray(current?.trees) && Array.isArray(current?.reports)) publish(current);
          else if (removed || openState === "error" || openState === "open") publish(null);
        };
        stopTimeline = projection.subscribe(update);
        stopSession = session.subscribe(() => {
          if (!projection.getSnapshot() || session.getSnapshot().removed) update();
        });
        update();
      }).catch(() => publish(null));
    } catch {
      publish(null);
    }
    return () => {
      controller.abort();
      stopTimeline?.();
      stopSession?.();
      ref?.release();
    };
  }, [sessions, id2, attempt]);
  return result?.id === id2 && result.attempt === attempt ? result.view : void 0;
}
function Steps({ tasks, label: label2 }) {
  const titles = {
    pending: label2("Pending", "待办"),
    active: label2("Working", "进行中"),
    blocked: label2("Blocked", "受阻"),
    paused: label2("Paused", "已暂停"),
    done: label2("Done", "已完成"),
    retired: label2("Retired", "已停止")
  };
  const branches = /* @__PURE__ */ new Map();
  for (const task of tasks) {
    const parent = task.parent ?? null;
    if (!branches.has(parent)) branches.set(parent, []);
    branches.get(parent).push(task);
  }
  function list(parent) {
    const children = branches.get(parent);
    return children?.length ? /* @__PURE__ */ import_react6.default.createElement("ul", null, children.map((task) => /* @__PURE__ */ import_react6.default.createElement("li", { key: task.id }, /* @__PURE__ */ import_react6.default.createElement("strong", null, task.title), " · ", titles[task.status] ?? task.status, [task.description, task.note, task.details].filter(Boolean).map((line, index) => /* @__PURE__ */ import_react6.default.createElement("p", { key: index }, line)), list(task.id)))) : null;
  }
  return list(null) ?? /* @__PURE__ */ import_react6.default.createElement("p", null, label2("No saved steps.", "没有已保存的步骤。"));
}
function openOfficialTimeline(ctx, sessionId, onNavigate) {
  const mounted = ctx.sidebarRight.mounted;
  let frame;
  const reveal = () => {
    if (mounted.getSnapshot() !== sessionId || frame !== void 0) return;
    frame = requestAnimationFrame(() => {
      frame = void 0;
      if (mounted.getSnapshot() !== sessionId) return;
      cleanup();
      if (ctx.sidebarRightTabs.get("timeline")) ctx.sidebarRight.openTab("timeline");
    });
  };
  const cleanup = () => {
    stop();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
  const timer = setTimeout(cleanup, 5e3);
  const stop = mounted.subscribe(reveal);
  try {
    onNavigate?.();
    ctx.uiWorkspace.openSession(sessionId);
    ctx.layout.selectPanel(null);
    reveal();
  } catch (error) {
    cleanup();
    throw error;
  }
}
function History({ ctx, initial, sessionIds, cards, label: label2, onNavigate }) {
  const [chosen, select] = (0, import_react6.useState)(initial);
  const [attempt, retry] = (0, import_react6.useState)(0);
  const [error, setError] = (0, import_react6.useState)("");
  const id2 = sessionIds.includes(chosen) ? chosen : initial;
  const view = useTimeline(ctx.sessions, id2, attempt);
  const summaries = useStore(ctx.sessions.list);
  const workspace = ctx.get("workspaces")?.list;
  const { archivedSessionIds } = useStore(workspace);
  const archived = archivedSessionIds?.includes(id2);
  const linked = /* @__PURE__ */ new Map();
  for (const card of cards) {
    if (card.groupTimeline?.sessionId === id2) linked.set(card.groupTimeline.treeId, card.title);
  }
  const open = async () => {
    try {
      if (archived) await ctx.uiWorkspace.unarchiveSession(id2);
      openOfficialTimeline(ctx, id2, onNavigate);
    } catch (e) {
      setError(e.message);
    }
  };
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mek-board-history" }, /* @__PURE__ */ import_react6.default.createElement("label", null, label2("Source session", "来源会话"), /* @__PURE__ */ import_react6.default.createElement("select", { value: id2, onChange: (e) => {
    setError("");
    select(e.target.value);
  } }, sessionIds.map((value) => /* @__PURE__ */ import_react6.default.createElement("option", { key: value, value }, summaries.byId[value]?.displayTitle ?? value)))), view === void 0 ? /* @__PURE__ */ import_react6.default.createElement("p", { role: "status" }, label2("Loading history…", "正在加载历史…")) : !view || view.error ? /* @__PURE__ */ import_react6.default.createElement("p", { role: "alert" }, label2("Session history is unavailable.", "暂时无法读取会话历史。"), " ", /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", onClick: () => retry((n) => n + 1) }, label2("Retry", "重试"))) : /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, view.trees.length === 0 && /* @__PURE__ */ import_react6.default.createElement("p", null, label2("No saved task trees in this session.", "这个会话没有已保存的任务树。")), view.trees.map((tree) => /* @__PURE__ */ import_react6.default.createElement("details", { key: JSON.stringify([id2, tree.id]), "data-tree-id": tree.id, "data-session-id": id2 }, /* @__PURE__ */ import_react6.default.createElement("summary", null, tree.title), linked.has(tree.id) && /* @__PURE__ */ import_react6.default.createElement("p", null, label2("Linked card", "关联卡片"), " · ", linked.get(tree.id)), tree.description && /* @__PURE__ */ import_react6.default.createElement("p", null, tree.description), /* @__PURE__ */ import_react6.default.createElement(Steps, { tasks: tree.tasks, label: label2 }))), view.reports.filter((report) => report.source !== "no-activity").map((report) => /* @__PURE__ */ import_react6.default.createElement("details", { key: JSON.stringify([id2, report.id]) }, /* @__PURE__ */ import_react6.default.createElement("summary", null, label2("Report", "报告"), " · ", new Date(report.end).toLocaleString()), ["progress", "uncertainties", "userActions"].map((field, i) => report.summary?.[field]?.length > 0 && /* @__PURE__ */ import_react6.default.createElement("section", { key: field }, /* @__PURE__ */ import_react6.default.createElement("strong", null, [label2("Progress", "进展"), label2("Uncertainties", "待核实"), label2("User actions", "需要处理")][i]), /* @__PURE__ */ import_react6.default.createElement("ul", null, report.summary[field].map((line, n) => /* @__PURE__ */ import_react6.default.createElement("li", { key: n }, line)))))))), /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", onClick: () => void open() }, archived ? label2("Restore and open in Timeline", "恢复会话并打开官方时间线") : label2("Open in Timeline", "打开官方时间线")), error && /* @__PURE__ */ import_react6.default.createElement("p", { role: "alert" }, error));
}
function ProjectTimeline({ ctx, projectId, sessionId, sessionIds = [], cards = [], label: label2, onNavigate }) {
  const [expanded, setExpanded] = (0, import_react6.useState)(null);
  if (!ctx.sidebarRightTabs.get("timeline") || !sessionIds.length) return null;
  const open = expanded === projectId;
  return /* @__PURE__ */ import_react6.default.createElement("section", { className: "mek-board-history-section" }, /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", "aria-expanded": open, onClick: () => setExpanded(open ? null : projectId) }, label2("Session task trees and reports", "会话任务树与报告")), open && /* @__PURE__ */ import_react6.default.createElement(
    History,
    {
      key: projectId,
      ctx,
      initial: sessionIds.includes(sessionId) ? sessionId : sessionIds[0],
      sessionIds,
      cards,
      label: label2,
      onNavigate
    }
  ));
}

// client/index.jsx
var id = "dsh-mek-board";
var kind = "mek-project-board";
var inject = ["slots", "contextMenus", "sidebarRightTabs", "sidebarRight", "uiWorkspace", "layout", "sessions", "locale"];
function apply(ctx) {
  const draftFor = createDrafts();
  let sharedEvents;
  let botUi;
  ctx.inject(["mekEvents"], (scope) => {
    sharedEvents = scope.mekEvents;
    return () => {
      sharedEvents = void 0;
    };
  });
  ctx.inject(["mekBotUi"], (scope) => {
    botUi = scope.mekBotUi;
    return () => {
      botUi = void 0;
    };
  });
  const getEvents = () => sharedEvents;
  const getLocale = () => ctx.locale.getSnapshot().active;
  const subscribeLocale = (listener) => ctx.locale.subscribe(listener);
  configureLanguage(getLocale);
  const openSession = (sessionId) => {
    ctx.uiWorkspace.openSession(sessionId);
    ctx.layout.selectPanel(null);
  };
  function Panel({ sessionId, projectId, cardId, onNavigate }) {
    (0, import_react7.useSyncExternalStore)(subscribeLocale, getLocale);
    return /* @__PURE__ */ import_react7.default.createElement(
      BoardPanel,
      {
        draftFor,
        key: sessionId ?? "",
        sessionId,
        projectId,
        cardId,
        getEvents,
        openSession: (target) => {
          onNavigate?.();
          openSession(target);
        },
        openBotTask: botUi?.openTasks ? (target, taskId, review) => {
          onNavigate?.();
          botUi.openTasks(target, taskId, review);
        } : void 0,
        renderTimeline: (board) => /* @__PURE__ */ import_react7.default.createElement(
          ProjectTimeline,
          {
            ctx,
            projectId: board.projectId,
            sessionId,
            sessionIds: board.sessionIds,
            cards: board.cards,
            label,
            onNavigate
          }
        )
      }
    );
  }
  function Drawer({ sessionId, projectId, cardId, close }) {
    (0, import_react7.useSyncExternalStore)(subscribeLocale, getLocale);
    return /* @__PURE__ */ import_react7.default.createElement(BoardDrawer, { close }, /* @__PURE__ */ import_react7.default.createElement(Panel, { sessionId, projectId, cardId, onNavigate: close }));
  }
  ctx.provide("mekBoardUi", { Drawer });
  ctx.effect(
    () => ctx.sidebarRightTabs.register({ id, kind, title: () => label("Project board", "项目看板") }),
    "MEK project board right page"
  );
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    name: "sidebar.right.pane.tab",
    key: id,
    inject: (sessionId) => ({ sessionId })
  }, Panel)), "MEK project board page");
  ctx.effect(() => ctx.contextMenus.register({
    id: "mek.projectBoard",
    target: "sessionHeader",
    order: 180,
    resolve: ({ sessionId }) => sessionId ? [{
      id: "project-board",
      label: label("Project board", "项目看板"),
      run: () => {
        if (ctx.sidebarRight.mounted.getSnapshot() === sessionId) ctx.sidebarRight.openTab(kind);
      }
    }] : []
  }), "MEK project board session header action");
}
return Object.defineProperty({ ...module.exports }, Symbol.toStringTag, { value: 'Module' })
  },
})
