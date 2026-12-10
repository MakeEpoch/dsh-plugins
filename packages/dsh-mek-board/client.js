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
var import_react5 = __toESM(require("react"), 1);

// client/board.jsx
var import_react2 = __toESM(require("react"), 1);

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

// client/locale.js
var getLanguage = () => globalThis.navigator?.language;
function configureLanguage(read) {
  getLanguage = read;
}
var label = (en, zh) => getLanguage()?.startsWith("zh") ? zh : en;

// client/repeat.jsx
var import_react = __toESM(require("react"), 1);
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
function RepeatFields({ initial, canAutoStart }) {
  const [kind2, setKind] = (0, import_react.useState)(initial?.kind ?? "");
  return /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("label", null, label("Repeat", "重复"), /* @__PURE__ */ import_react.default.createElement("select", { "aria-label": label("Repeat", "重复"), name: "repeatKind", value: kind2, onChange: (event) => setKind(event.target.value) }, /* @__PURE__ */ import_react.default.createElement("option", { value: "" }, label("Does not repeat", "不重复")), /* @__PURE__ */ import_react.default.createElement("option", { value: "daily" }, label("Daily", "每天")), /* @__PURE__ */ import_react.default.createElement("option", { value: "weekly" }, label("Weekly", "每周")), /* @__PURE__ */ import_react.default.createElement("option", { value: "after" }, label("After acceptance", "验收通过后")))), kind2 && /* @__PURE__ */ import_react.default.createElement("div", { className: "mek-board-repeat-fields" }, kind2 === "weekly" && /* @__PURE__ */ import_react.default.createElement("label", null, label("Day of week", "星期"), /* @__PURE__ */ import_react.default.createElement("select", { "aria-label": label("Day of week", "星期"), name: "repeatWeekday", defaultValue: initial?.weekday ?? 1 }, [1, 2, 3, 4, 5, 6, 0].map((day) => /* @__PURE__ */ import_react.default.createElement("option", { key: day, value: day }, label(...weekdays[day]))))), kind2 === "after" ? /* @__PURE__ */ import_react.default.createElement("label", null, label("Days after acceptance", "验收通过后间隔天数"), /* @__PURE__ */ import_react.default.createElement("input", { required: true, type: "number", name: "repeatDays", min: "1", max: "365", step: "1", defaultValue: initial?.days ?? 7 })) : /* @__PURE__ */ import_react.default.createElement("label", null, label("Time (Beijing)", "北京时间"), /* @__PURE__ */ import_react.default.createElement("input", { required: true, type: "time", name: "repeatTime", defaultValue: initial?.time ?? "09:00" })), /* @__PURE__ */ import_react.default.createElement("p", null, kind2 === "after" ? label("The interval begins when this card is accepted.", "本期验收通过后开始计时。") : label("A scheduled occurrence is skipped while this card is still open.", "到点时本期尚未验收，将跳过该次。")), canAutoStart ? /* @__PURE__ */ import_react.default.createElement("label", { className: "mek-board-repeat-auto" }, /* @__PURE__ */ import_react.default.createElement("input", { type: "checkbox", name: "repeatAutoStart", defaultChecked: initial?.autoStart === true }), label("Automatically start future cards", "自动开始后续卡片")) : /* @__PURE__ */ import_react.default.createElement("p", null, label("Future cards enter To do. Choose a Bot or DSH session to enable automatic start.", "后续卡片进入待办。选择 Bot 或 DSH 会话可启用自动开始。"))));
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
  return /* @__PURE__ */ import_react.default.createElement("section", { className: "mek-board-repeat-detail", "aria-label": label("Recurring cards", "重复卡片") }, card.repeat && /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("strong", null, repeatLabel(card.repeat)), /* @__PURE__ */ import_react.default.createElement("div", null, card.repeat.autoStart ? label("Automatically start future cards", "自动开始后续卡片") : label("Add future cards to To do", "后续卡片加入待办")), !card.repeatError && /* @__PURE__ */ import_react.default.createElement("div", null, when ? /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, due <= Date.now() ? label("Due", "已到期") : label("Next due", "下次到期"), " · ", /* @__PURE__ */ import_react.default.createElement("time", { dateTime: new Date(due).toISOString() }, when, " ", label("Beijing time", "北京时间"))) : label("Next occurrence will be scheduled after acceptance.", "下期时间待本期验收后确定。"))), card.autoStartError && /* @__PURE__ */ import_react.default.createElement("p", { role: "status", className: "mek-project-board-error" }, label("Automatic start needs attention", "自动开始需要处理"), " · ", card.autoStartError), card.repeatError && /* @__PURE__ */ import_react.default.createElement("p", { role: "status", className: "mek-project-board-error" }, label("Repeat paused", "重复已暂停"), " · ", card.repeatError), /* @__PURE__ */ import_react.default.createElement("div", { className: "mek-project-board-actions" }, card.previousCardId && /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => select(card.previousCardId) }, label("Previous card", "上一期卡片")), card.nextCardId && /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => select(card.nextCardId) }, label("Next card", "下一期卡片")), card.repeat && /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: stop, disabled: saving }, label("Stop repeating", "停止重复"))));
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
var lines = (value) => value.split("\n").map((item) => item.trim()).filter(Boolean);
var empty = [];
var displayDate = (value) => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString() : "";
function useProjects(sessionId, preferred) {
  const [state, setState] = (0, import_react2.useState)(null);
  const [chosen, choose] = (0, import_react2.useState)("");
  const [failure, fail] = (0, import_react2.useState)("");
  const [attempt, retry] = (0, import_react2.useState)(0);
  (0, import_react2.useEffect)(() => {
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
    return () => controller.abort();
  }, [sessionId, preferred, attempt]);
  return { state, chosen, choose, failure, retry: () => retry((value) => value + 1) };
}
function useBoard(projectId, getEvents) {
  const [snapshot, setSnapshot] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)("");
  const [saving, setSaving] = (0, import_react2.useState)(false);
  const [reload, setReload] = (0, import_react2.useState)(0);
  const active = (0, import_react2.useRef)("");
  const savingProject = (0, import_react2.useRef)("");
  (0, import_react2.useEffect)(() => {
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
  const dialogue = (0, import_react2.useRef)(null);
  (0, import_react2.useLayoutEffect)(() => {
    const node = dialogue.current;
    node.showModal();
    return () => node.close();
  }, []);
  return /* @__PURE__ */ import_react2.default.createElement(
    "dialog",
    {
      className: "mek-board-expanded",
      ref: dialogue,
      "aria-label": label("Expanded project board", "展开的项目看板"),
      onCancel: (event) => {
        event.preventDefault();
        close();
      }
    },
    children
  );
}
var actions = {
  create: ["Create card", "创建卡片"],
  edit: ["Edit card", "编辑卡片"],
  submit: ["Submit for review", "提交验收"],
  return: ["Return for changes", "退回修改"],
  accept: ["Accept result", "通过验收"]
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
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("label", null, fieldLabel, /* @__PURE__ */ import_react2.default.createElement("select", { value: value.mode, onChange: (event) => update(changeExecution(value, "mode", event.target.value)) }, inherit2 && /* @__PURE__ */ import_react2.default.createElement("option", { value: "inherit" }, label("Project default", "继承项目默认")), /* @__PURE__ */ import_react2.default.createElement("option", { value: "manual" }, label("Manual", "手动处理")), /* @__PURE__ */ import_react2.default.createElement("option", { value: "session", disabled: sessionAvailable === false && value.mode !== "session" }, label("New DSH session", "新建 DSH 会话")), /* @__PURE__ */ import_react2.default.createElement("option", { value: "bot", disabled: !targets.length && value.mode !== "bot" }, label("Bot", "Bot")))), value.mode === "inherit" && /* @__PURE__ */ import_react2.default.createElement("small", { className: "mek-project-board-muted" }, label("Project default", "项目默认"), " · ", executionLabel(defaultExecution, targets, true)), value.mode === "bot" && /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("label", null, label("Bot or group", "Bot 或群聊"), /* @__PURE__ */ import_react2.default.createElement("select", { required: true, value: value.target ?? "", onChange: (event) => update(changeExecution(value, "target", event.target.value)) }, /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, label("Select a Bot or group", "选择 Bot 或群聊")), value.target && !target && /* @__PURE__ */ import_react2.default.createElement("option", { value: value.target }, label("Unavailable target", "目标暂不可用")), targets.map((item) => /* @__PURE__ */ import_react2.default.createElement("option", { key: item.id, value: item.id }, item.title)))), (target?.workers?.length > 0 || value.worker) && /* @__PURE__ */ import_react2.default.createElement("label", null, label("Worker", "执行 Bot"), /* @__PURE__ */ import_react2.default.createElement("select", { value: value.worker ?? "", onChange: (event) => update(changeExecution(value, "worker", event.target.value)) }, /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, label("Default worker", "默认执行者")), value.worker && !workerPresent && /* @__PURE__ */ import_react2.default.createElement("option", { value: value.worker }, label("Unavailable worker", "执行者暂不可用")), target?.workers?.map((item) => /* @__PURE__ */ import_react2.default.createElement("option", { key: item.id, value: item.id }, item.title))))));
}
function BoardSettings({ board, targets, saving, execute, close }) {
  const [value, setValue] = (0, import_react2.useState)(board.defaultExecution ?? { mode: "manual" });
  const [revision] = (0, import_react2.useState)(board.revision);
  const submit = async (event) => {
    event.preventDefault();
    if (await execute("settings", { revision, defaultExecution: value })) close();
  };
  return /* @__PURE__ */ import_react2.default.createElement("form", { className: "mek-project-board-form", onSubmit: submit, "aria-label": label("Board settings", "看板设置") }, /* @__PURE__ */ import_react2.default.createElement(ExecutionSelect, { value, update: setValue, targets, sessionAvailable: board.sessionAvailable }), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-actions" }, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: saving, onClick: close }, label("Cancel", "取消")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "submit", disabled: saving || !executionReady(value, targets, board.sessionAvailable), "data-primary": true }, label("Save settings", "保存设置"))));
}
function CardForm({ mode, card, cards, targets, defaultExecution, sessionAvailable, sessionId, saving, execute, close }) {
  const edit = mode === "edit" || mode === "create";
  const [execution, setExecution] = (0, import_react2.useState)(() => executionFor(card, defaultExecution).configured);
  const effective = execution.mode === "inherit" ? defaultExecution : execution;
  const requestId = (0, import_react2.useRef)(null);
  const dependencyChoices = cards.filter((item) => item.id !== card?.id && !item.external && (!item.archivedAt || item.column === "done"));
  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    let payload;
    if (edit) {
      requestId.current ??= crypto.randomUUID();
      payload = {
        title: String(form.get("title")).trim(),
        instruction: String(form.get("instruction")).trim(),
        criteria: lines(String(form.get("criteria"))),
        dependencies: form.getAll("dependency"),
        attachments: lines(String(form.get("attachments"))),
        execution,
        repeat: readRepeat(form),
        ...mode === "create" ? { requestId: requestId.current, ...sessionId ? { sessionId } : {} } : {}
      };
    } else if (mode === "return") {
      payload = { feedback: String(form.get("feedback")).trim() };
    } else {
      const summary = String(form.get("summary")).trim();
      const evidence = String(form.get("evidence")).trim();
      payload = { ...summary ? { summary } : {}, ...evidence ? { evidence } : {} };
      if (mode === "submit") payload.artifacts = lines(String(form.get("artifacts")));
    }
    if (await execute(mode, { ...card ? { id: card.id, revision: card.revision, botVersion: card.botVersion } : {}, ...payload })) close();
  };
  const unavailable = edit && !executionReady(execution, targets, sessionAvailable);
  return /* @__PURE__ */ import_react2.default.createElement("form", { className: "mek-project-board-form", onSubmit: submit, "aria-label": label(...actions[mode]) }, edit ? /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("label", null, label("Card title", "卡片标题"), /* @__PURE__ */ import_react2.default.createElement("input", { autoFocus: true, name: "title", required: true, maxLength: 240, defaultValue: card?.title })), /* @__PURE__ */ import_react2.default.createElement("label", null, label("Instructions", "任务说明"), /* @__PURE__ */ import_react2.default.createElement("textarea", { name: "instruction", rows: 3, defaultValue: card?.instruction })), /* @__PURE__ */ import_react2.default.createElement("label", null, label("Acceptance criteria", "验收要求"), /* @__PURE__ */ import_react2.default.createElement(
    "textarea",
    {
      name: "criteria",
      rows: 2,
      defaultValue: card?.criteria?.join("\n"),
      placeholder: label("One requirement per line", "每行一项要求")
    }
  )), /* @__PURE__ */ import_react2.default.createElement("label", null, label("Input references", "输入引用"), /* @__PURE__ */ import_react2.default.createElement(
    "textarea",
    {
      name: "attachments",
      rows: 2,
      defaultValue: card?.attachments?.join("\n"),
      placeholder: label("One file path or reference per line", "每行一个文件路径或引用")
    }
  )), dependencyChoices.length > 0 && /* @__PURE__ */ import_react2.default.createElement("label", null, label("Prerequisite cards", "前置卡片"), /* @__PURE__ */ import_react2.default.createElement("select", { name: "dependency", multiple: true, defaultValue: card?.dependencies ?? [] }, dependencyChoices.map((item) => /* @__PURE__ */ import_react2.default.createElement("option", { key: item.id, value: item.id }, item.title)))), /* @__PURE__ */ import_react2.default.createElement(ExecutionSelect, { value: execution, update: setExecution, targets, defaultExecution, sessionAvailable, inherit: true }), /* @__PURE__ */ import_react2.default.createElement(RepeatFields, { initial: card?.repeat, canAutoStart: effective.mode !== "manual" && executionReady(effective, targets, sessionAvailable) }), sessionId && mode === "create" && /* @__PURE__ */ import_react2.default.createElement("small", null, label("Links to this conversation", "关联当前会话"))) : mode === "return" ? /* @__PURE__ */ import_react2.default.createElement("label", null, label("Changes needed", "需要修改什么"), /* @__PURE__ */ import_react2.default.createElement("textarea", { autoFocus: true, required: true, name: "feedback", rows: 4 })) : /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("label", null, label("Result summary", "结果摘要"), /* @__PURE__ */ import_react2.default.createElement("textarea", { autoFocus: true, name: "summary", rows: 3, defaultValue: mode === "accept" ? card?.report?.summary : void 0, required: mode === "submit" })), /* @__PURE__ */ import_react2.default.createElement("label", null, label("Evidence reviewed", "验证依据"), /* @__PURE__ */ import_react2.default.createElement("textarea", { name: "evidence", rows: 3, defaultValue: mode === "accept" ? card?.report?.evidence : void 0, required: mode === "submit" })), mode === "submit" && /* @__PURE__ */ import_react2.default.createElement("label", null, label("Artifacts", "交付物"), /* @__PURE__ */ import_react2.default.createElement("textarea", { name: "artifacts", rows: 2, placeholder: label("One reference per line", "每行一份交付物引用") }))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-actions" }, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: saving, onClick: close }, label("Cancel", "取消")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "submit", disabled: saving || unavailable, "data-primary": true }, label(...actions[mode]))));
}
function CardHistory({ card }) {
  if (!card.history?.length) return null;
  return /* @__PURE__ */ import_react2.default.createElement("details", { className: "mek-project-board-history" }, /* @__PURE__ */ import_react2.default.createElement("summary", null, label("Card history", "卡片记录"), " · ", card.history.length), /* @__PURE__ */ import_react2.default.createElement("ol", null, [...card.history].reverse().map((entry, index) => /* @__PURE__ */ import_react2.default.createElement("li", { key: entry.id ?? index }, /* @__PURE__ */ import_react2.default.createElement("strong", null, status(entry.column ?? entry.to) || {
    created: label("Created", "新增"),
    edited: label("Edited", "编辑"),
    archived: label("Archived", "归档"),
    repeated: label("Created next occurrence", "已生成下一期"),
    "repeat-stopped": label("Stopped repeating", "已停止重复"),
    "repeat-paused": label("Repeat paused", "重复已暂停"),
    "auto-start-failed": label("Automatic start failed", "自动开始失败"),
    started: label("Started", "开工"),
    submitted: label("Submitted", "提交"),
    returned: label("Returned", "退回"),
    accepted: label("Accepted", "验收")
  }[entry.event ?? entry.kind ?? entry.type] || label("Activity", "任务动态")), entry.at && /* @__PURE__ */ import_react2.default.createElement("time", null, displayDate(entry.at)), (typeof entry.detail === "string" ? entry.detail : entry.detail?.summary) && /* @__PURE__ */ import_react2.default.createElement("p", null, typeof entry.detail === "string" ? entry.detail : entry.detail.summary), entry.detail?.evidence && /* @__PURE__ */ import_react2.default.createElement("p", null, entry.detail.evidence)))));
}
function CardQuestion({ card, saving, execute }) {
  const [answer, setAnswer] = (0, import_react2.useState)("");
  const decision = card.decision;
  return /* @__PURE__ */ import_react2.default.createElement("form", { className: "mek-project-board-form", onSubmit: (event) => {
    event.preventDefault();
    void execute("answer", { id: card.id, revision: card.revision, decisionId: decision.id, botVersion: card.botVersion, answer: answer.trim() });
  } }, /* @__PURE__ */ import_react2.default.createElement("strong", null, decision.question), decision.detail && /* @__PURE__ */ import_react2.default.createElement("p", null, decision.detail), decision.options?.length > 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-actions" }, decision.options.map((item, index) => {
    const option = typeof item === "string" ? item : item.label;
    return option && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", key: index, onClick: () => setAnswer(option) }, option);
  })), /* @__PURE__ */ import_react2.default.createElement("label", null, label("Your answer", "你的回复"), /* @__PURE__ */ import_react2.default.createElement("textarea", { required: true, value: answer, rows: 2, onChange: (event) => setAnswer(event.target.value) })), /* @__PURE__ */ import_react2.default.createElement("button", { type: "submit", disabled: saving || !answer.trim(), "data-primary": true }, label("Send answer", "发送回复")));
}
function CardDetails({ card, cards, targets, defaultExecution, sessionAvailable, saving, execute, openSession, openBotTask, select, back }) {
  const [editing, setEditing] = (0, import_react2.useState)(null);
  const action = (mode, standalone = false) => /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      disabled: saving,
      "data-primary": standalone || void 0,
      onClick: () => setEditing({ mode, card })
    },
    label(...actions[mode])
  );
  const dependencies = card.dependencies?.flatMap((id2) => cards.find((item) => item.id === id2) ?? []);
  const external = card.external === true;
  const { configured, effective } = executionFor(card, defaultExecution);
  const move = (endpoint) => void execute(endpoint, {
    id: card.id,
    revision: card.revision,
    ...endpoint === "start" && !card.pendingAction ? { expectedExecution: effective } : {}
  });
  const startBlocked = !executionReady(effective, targets, sessionAvailable);
  const sourceSession = card.originSessionId ?? card.sessionId;
  return /* @__PURE__ */ import_react2.default.createElement("article", { className: "mek-project-board-detail", "data-board-detail": card.id }, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: back }, label("Back to board", "返回看板")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-subtitle" }, /* @__PURE__ */ import_react2.default.createElement("span", null, status(card.column)), card.archivedAt && /* @__PURE__ */ import_react2.default.createElement("span", null, label("Archived", "已归档"))), /* @__PURE__ */ import_react2.default.createElement("h2", null, card.title), card.instruction && card.instruction !== card.title && /* @__PURE__ */ import_react2.default.createElement("p", null, card.instruction), /* @__PURE__ */ import_react2.default.createElement("dl", { className: "mek-project-board-execution" }, /* @__PURE__ */ import_react2.default.createElement("div", null, /* @__PURE__ */ import_react2.default.createElement("dt", null, label("Execution source", "执行来源")), /* @__PURE__ */ import_react2.default.createElement("dd", null, configured.mode === "inherit" ? label("Project default", "继承项目默认") : label("Set on this card", "卡片单独设置"))), /* @__PURE__ */ import_react2.default.createElement("div", null, /* @__PURE__ */ import_react2.default.createElement("dt", null, label("Execution mode", "实际执行方式")), /* @__PURE__ */ import_react2.default.createElement("dd", null, executionLabel(effective, targets, card.column === "todo")))), /* @__PURE__ */ import_react2.default.createElement(
    RepeatDetails,
    {
      card,
      select,
      saving,
      stop: () => move("stop-repeat")
    }
  ), sourceSession && sourceSession !== card.executionSessionId && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: () => openSession(sourceSession) }, label("Open source conversation", "查看原会话"), " ↗"), card.executionSessionId && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: () => openSession(card.executionSessionId) }, label("Open execution conversation", "查看执行会话"), " ↗"), external && card.targetId && openBotTask && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: () => openBotTask(card.targetId, card.sourceId ?? card.id.replace(/^bot:/, "")) }, label("Open Bot tasks", "查看 Bot 任务"), " ↗"), card.attachments?.length > 0 && /* @__PURE__ */ import_react2.default.createElement("section", null, /* @__PURE__ */ import_react2.default.createElement("strong", null, label("Inputs", "输入引用")), /* @__PURE__ */ import_react2.default.createElement("ul", null, card.attachments.map((item) => /* @__PURE__ */ import_react2.default.createElement("li", { key: item }, item)))), dependencies?.length > 0 && /* @__PURE__ */ import_react2.default.createElement("section", null, /* @__PURE__ */ import_react2.default.createElement("strong", null, label("Prerequisites", "前置任务")), /* @__PURE__ */ import_react2.default.createElement("ul", null, dependencies.map((item) => /* @__PURE__ */ import_react2.default.createElement("li", { key: item.id }, item.title, " · ", status(item.column))))), card.criteria?.length > 0 && /* @__PURE__ */ import_react2.default.createElement("section", null, /* @__PURE__ */ import_react2.default.createElement("strong", null, label("Acceptance criteria", "验收要求")), /* @__PURE__ */ import_react2.default.createElement("ul", null, card.criteria.map((item, index) => /* @__PURE__ */ import_react2.default.createElement("li", { key: index }, item)))), card.report && /* @__PURE__ */ import_react2.default.createElement("section", { className: "mek-project-board-report" }, /* @__PURE__ */ import_react2.default.createElement("strong", null, label("Result", "交付结果")), card.report.summary && /* @__PURE__ */ import_react2.default.createElement("p", null, card.report.summary), card.report.evidence && /* @__PURE__ */ import_react2.default.createElement("p", null, card.report.evidence), card.report.artifacts?.length > 0 && /* @__PURE__ */ import_react2.default.createElement("ul", null, card.report.artifacts.map((item, index) => /* @__PURE__ */ import_react2.default.createElement("li", { key: index }, typeof item === "string" ? item : item.label ?? item.path)))), card.pendingAction && !external && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: saving, onClick: () => move(card.pendingAction) }, label("Retry pending action", "重试待确认操作")), card.decision && !external && !card.pendingAction && /* @__PURE__ */ import_react2.default.createElement(CardQuestion, { key: card.decision.id, card, saving, execute }), editing ? /* @__PURE__ */ import_react2.default.createElement(
    CardForm,
    {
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
  ) : !card.archivedAt && !external && !card.pendingAction && /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-actions" }, card.column === "todo" && /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, action("edit"), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: saving || startBlocked || card.blockedBy?.length > 0, "data-primary": true, onClick: () => move("start") }, label("Start", "开始"))), card.column === "doing" && effective.mode !== "bot" && action("submit", true), card.column === "review" && /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, action("return"), action("accept", true)), (card.column === "todo" || card.column === "done") && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: saving, onClick: () => move("archive") }, card.repeat ? label("Archive and stop repeating", "归档并停止重复") : label("Archive", "归档"))), /* @__PURE__ */ import_react2.default.createElement(CardHistory, { card }));
}
function Card({ item, select, draggable, drag, drop, endDrag, shift, busy, start, startBlocked, execution }) {
  return /* @__PURE__ */ import_react2.default.createElement(
    "article",
    {
      className: "mek-project-board-card",
      "data-board-card": item.id,
      draggable,
      onDragStart: draggable ? (event) => drag(event, item.id) : void 0,
      onDragEnd: endDrag,
      onDragOver: draggable ? (event) => event.preventDefault() : void 0,
      onDrop: draggable ? (event) => drop(event, item.id) : void 0
    },
    /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "mek-project-board-card-title", onClick: select }, item.title),
    item.repeat && /* @__PURE__ */ import_react2.default.createElement("small", null, repeatLabel(item.repeat)),
    execution && /* @__PURE__ */ import_react2.default.createElement("small", null, label("Execution", "执行"), " · ", execution),
    item.report?.summary && /* @__PURE__ */ import_react2.default.createElement("small", null, item.report.summary),
    item.waitForUser && /* @__PURE__ */ import_react2.default.createElement("small", null, label("Needs your answer", "等你回复")),
    item.external && /* @__PURE__ */ import_react2.default.createElement("small", null, label("Linked Bot task", "关联的 Bot 任务")),
    item.blockedBy?.length > 0 && /* @__PURE__ */ import_react2.default.createElement("small", null, label("Waiting for ", "等待 "), item.blockedBy.map((entry) => entry.title).join(" · ")),
    draggable && /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-actions" }, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: busy || startBlocked || item.blockedBy?.length > 0, onClick: start }, label("Start", "开始")), shift && /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", "aria-label": label("Move earlier", "向前移动"), disabled: !shift.earlier || busy, onClick: () => shift.move(-1) }, "↑"), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", "aria-label": label("Move later", "向后移动"), disabled: !shift.later || busy, onClick: () => shift.move(1) }, "↓")))
  );
}
function ProjectCards({ data, sessionId, tools, openSession, openBotTask, renderTimeline }) {
  const { error, saving, mutate, refresh } = tools;
  const [expanded, expand] = (0, import_react2.useState)(false);
  const [active, select] = (0, import_react2.useState)("");
  const [create, setCreate] = (0, import_react2.useState)(false);
  const [settings, setSettings] = (0, import_react2.useState)(false);
  const [includeArchived, toggleArchived] = (0, import_react2.useState)(false);
  const [needsMe, toggleNeedsMe] = (0, import_react2.useState)(false);
  const [query, setQuery] = (0, import_react2.useState)("");
  const dragged = (0, import_react2.useRef)("");
  const focus = (0, import_react2.useRef)(null);
  const cards = data.cards ?? empty;
  const targets = data.botTargets ?? empty;
  const defaultExecution = data.defaultExecution ?? { mode: "manual" };
  const sessionAvailable = data.sessionAvailable !== false;
  const selected = cards.find((item) => item.id === active);
  const backlog = cards.filter((item) => item.column === "todo" && !item.archivedAt && !item.external && !item.pendingAction);
  const execute = (endpoint, payload) => mutate(endpoint, payload);
  const start = (card, execution) => void execute("start", { id: card.id, revision: card.revision, expectedExecution: execution });
  const reorder = (id2, destination) => {
    const index = backlog.findIndex((item2) => item2.id === id2);
    if (saving || index < 0 || destination < 0 || destination >= backlog.length || index === destination) return;
    const ids = backlog.map((item2) => item2.id);
    const [item] = ids.splice(index, 1);
    ids.splice(destination, 0, item);
    void execute("reorder", { revision: data.revision, ids });
  };
  const clearDrag = () => {
    dragged.current = "";
  };
  const queryText = query.trim().toLocaleLowerCase();
  const shown = queryText ? cards.filter((item) => item.title.toLocaleLowerCase().includes(queryText)) : cards;
  const visible = (id2) => shown.filter((item) => item.column === id2 && !item.archivedAt && (!needsMe || item.waitForUser || item.column === "review"));
  const emptyBoard = !cards.some((item) => !item.archivedAt);
  const archived = includeArchived ? shown.filter((item) => item.archivedAt) : [];
  const body = /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-content", ref: focus }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-toolbar" }, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", "data-primary": true, onClick: () => {
    select("");
    setSettings(false);
    setCreate(true);
  } }, label("New card", "新建卡片")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", "aria-expanded": settings, onClick: () => {
    select("");
    setCreate(false);
    setSettings((value) => !value);
  } }, label("Board settings", "看板设置")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: () => expand(!expanded) }, expanded ? label("Close expanded board", "收起看板") : label("Expand board", "展开看板")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: refresh }, label("Refresh", "刷新"))), error && /* @__PURE__ */ import_react2.default.createElement("p", { role: "alert", className: "mek-project-board-error" }, error), settings ? /* @__PURE__ */ import_react2.default.createElement(BoardSettings, { board: data, targets, saving, execute, close: () => setSettings(false) }) : create ? /* @__PURE__ */ import_react2.default.createElement(CardForm, { mode: "create", cards, targets, defaultExecution, sessionAvailable, sessionId, saving, execute, close: () => setCreate(false) }) : selected ? /* @__PURE__ */ import_react2.default.createElement(
    CardDetails,
    {
      key: selected.id,
      card: selected,
      cards,
      targets,
      defaultExecution,
      sessionAvailable,
      saving,
      execute,
      openSession,
      openBotTask,
      select,
      back: () => {
        select("");
        requestAnimationFrame(() => focus.current?.querySelector(`[data-board-card="${CSS.escape(selected.id)}"] button`)?.focus());
      }
    }
  ) : /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-toolbar" }, /* @__PURE__ */ import_react2.default.createElement("input", { type: "search", "aria-label": label("Find a card", "查找卡片"), placeholder: label("Find a card", "查找卡片"), value: query, onChange: (event) => setQuery(event.target.value) }), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", "aria-pressed": needsMe, onClick: () => toggleNeedsMe(!needsMe) }, label("Needs me", "需要我")), cards.some((item) => item.archivedAt) && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", "aria-pressed": includeArchived, onClick: () => toggleArchived(!includeArchived) }, label("Archived", "已归档"))), emptyBoard && /* @__PURE__ */ import_react2.default.createElement("p", { className: "mek-project-board-muted" }, label("Add a card to plan work for this project.", "新建卡片，安排这个项目的工作。")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mek-project-board-columns" }, columns.map(([id2, en, zh]) => {
    const items = visible(id2);
    return /* @__PURE__ */ import_react2.default.createElement("section", { "aria-label": label(en, zh), "data-board-column": id2, key: id2 }, /* @__PURE__ */ import_react2.default.createElement("h2", null, label(en, zh), " ", /* @__PURE__ */ import_react2.default.createElement("span", null, items.length)), items.map((item) => {
      const index = backlog.indexOf(item);
      const { effective } = executionFor(item, defaultExecution);
      return /* @__PURE__ */ import_react2.default.createElement(
        Card,
        {
          key: item.id,
          item,
          busy: saving,
          select: () => select(item.id),
          draggable: index >= 0,
          startBlocked: !executionReady(effective, targets, sessionAvailable),
          start: () => start(item, effective),
          execution: id2 === "todo" && !item.external ? executionLabel(effective, targets, true) : void 0,
          endDrag: clearDrag,
          shift: index >= 0 && backlog.length > 1 ? { earlier: index > 0, later: index + 1 < backlog.length, move: (delta) => reorder(item.id, index + delta) } : null,
          drag: (event, id3) => {
            dragged.current = id3;
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", id3);
          },
          drop: (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (dragged.current) reorder(dragged.current, index);
            clearDrag();
          }
        }
      );
    }));
  })), renderTimeline?.(data), includeArchived && /* @__PURE__ */ import_react2.default.createElement("section", { className: "mek-project-board-archived" }, /* @__PURE__ */ import_react2.default.createElement("h2", null, label("Archived cards", "已归档卡片")), archived.map((item) => /* @__PURE__ */ import_react2.default.createElement(Card, { key: item.id, item, select: () => select(item.id) })))));
  return expanded ? /* @__PURE__ */ import_react2.default.createElement(Expand, { close: () => expand(false) }, body) : body;
}
function BoardPanel({ sessionId, projectId, getEvents, openSession, openBotTask, renderTimeline }) {
  const projects = useProjects(sessionId, projectId);
  const board = useBoard(projects.chosen, getEvents);
  return /* @__PURE__ */ import_react2.default.createElement("section", { className: "mek-project-board", "aria-label": label("Project board", "项目看板") }, /* @__PURE__ */ import_react2.default.createElement("style", null, styles), projects.failure && /* @__PURE__ */ import_react2.default.createElement("p", { role: "alert" }, projects.failure, " ", /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: projects.retry }, label("Retry", "重试"))), projects.state ? /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("label", { className: "mek-project-board-project" }, label("Project", "项目"), /* @__PURE__ */ import_react2.default.createElement("select", { value: projects.chosen, onChange: (event) => projects.choose(event.target.value) }, /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, label("Select a project", "选择项目")), projects.state.projects.map((project) => /* @__PURE__ */ import_react2.default.createElement("option", { key: project.id, value: project.id }, project.title)))), !projects.chosen && /* @__PURE__ */ import_react2.default.createElement("p", { className: "mek-project-board-muted" }, projects.state.projects.length ? label("Select a project to open its board.", "选择一个项目打开看板。") : label("Create a workspace in DSH to use its project board.", "请先在 DSH 中创建工作区，再使用项目看板。")), projects.chosen && !board.snapshot && (board.error ? /* @__PURE__ */ import_react2.default.createElement("p", { role: "alert" }, board.error, " ", /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", onClick: board.refresh }, label("Retry", "重试"))) : /* @__PURE__ */ import_react2.default.createElement("p", { role: "status" }, label("Loading board…", "正在加载看板…"))), board.snapshot && /* @__PURE__ */ import_react2.default.createElement(
    ProjectCards,
    {
      key: projects.chosen,
      data: board.snapshot,
      sessionId: projects.state.projectId === projects.chosen ? sessionId : void 0,
      tools: board,
      openSession,
      openBotTask,
      renderTimeline
    }
  )) : !projects.failure && /* @__PURE__ */ import_react2.default.createElement("p", { role: "status" }, label("Loading projects…", "正在加载项目…")));
}

// client/drawer.jsx
var import_react3 = __toESM(require("react"), 1);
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
  const ref = (0, import_react3.useRef)(null);
  const drag = (0, import_react3.useRef)(null);
  const [preferred, setPreferred] = (0, import_react3.useState)(readWidth);
  const [maximum, setMaximum] = (0, import_react3.useState)(() => document.documentElement.clientWidth);
  const minimum = Math.min(320, maximum);
  const clamp = (value) => Math.min(maximum, Math.max(minimum, Math.round(value)));
  const width = clamp(preferred);
  (0, import_react3.useLayoutEffect)(() => {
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
  return /* @__PURE__ */ import_react3.default.createElement(
    "dialog",
    {
      className: "mek-board-drawer",
      ref,
      style: { width },
      "aria-label": label("Project board drawer", "项目看板抽屉"),
      onCancel: (event) => {
        event.preventDefault();
        close();
      }
    },
    /* @__PURE__ */ import_react3.default.createElement("style", null, styles),
    /* @__PURE__ */ import_react3.default.createElement("header", null, /* @__PURE__ */ import_react3.default.createElement("strong", null, label("Project board", "项目看板")), /* @__PURE__ */ import_react3.default.createElement("button", { type: "button", onClick: close, "aria-label": label("Close project board", "关闭项目看板") }, "×")),
    /* @__PURE__ */ import_react3.default.createElement(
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
var import_react4 = __toESM(require("react"), 1);
var empty2 = {};
function useStore(store) {
  const subscribe = (0, import_react4.useCallback)((listener) => store ? store.subscribe(listener) : () => {
  }, [store]);
  const snapshot = (0, import_react4.useCallback)(() => store ? store.getSnapshot() : empty2, [store]);
  return (0, import_react4.useSyncExternalStore)(subscribe, snapshot);
}
function useTimeline(sessions, id2, attempt) {
  const [result, setResult] = (0, import_react4.useState)(null);
  (0, import_react4.useEffect)(() => {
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
    return children?.length ? /* @__PURE__ */ import_react4.default.createElement("ul", null, children.map((task) => /* @__PURE__ */ import_react4.default.createElement("li", { key: task.id }, /* @__PURE__ */ import_react4.default.createElement("strong", null, task.title), " · ", titles[task.status] ?? task.status, [task.description, task.note, task.details].filter(Boolean).map((line, index) => /* @__PURE__ */ import_react4.default.createElement("p", { key: index }, line)), list(task.id)))) : null;
  }
  return list(null) ?? /* @__PURE__ */ import_react4.default.createElement("p", null, label2("No saved steps.", "没有已保存的步骤。"));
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
  const [chosen, select] = (0, import_react4.useState)(initial);
  const [attempt, retry] = (0, import_react4.useState)(0);
  const [error, setError] = (0, import_react4.useState)("");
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
  return /* @__PURE__ */ import_react4.default.createElement("div", { className: "mek-board-history" }, /* @__PURE__ */ import_react4.default.createElement("label", null, label2("Source session", "来源会话"), /* @__PURE__ */ import_react4.default.createElement("select", { value: id2, onChange: (e) => {
    setError("");
    select(e.target.value);
  } }, sessionIds.map((value) => /* @__PURE__ */ import_react4.default.createElement("option", { key: value, value }, summaries.byId[value]?.displayTitle ?? value)))), view === void 0 ? /* @__PURE__ */ import_react4.default.createElement("p", { role: "status" }, label2("Loading history…", "正在加载历史…")) : !view || view.error ? /* @__PURE__ */ import_react4.default.createElement("p", { role: "alert" }, label2("Session history is unavailable.", "暂时无法读取会话历史。"), " ", /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", onClick: () => retry((n) => n + 1) }, label2("Retry", "重试"))) : /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, view.trees.length === 0 && /* @__PURE__ */ import_react4.default.createElement("p", null, label2("No saved task trees in this session.", "这个会话没有已保存的任务树。")), view.trees.map((tree) => /* @__PURE__ */ import_react4.default.createElement("details", { key: JSON.stringify([id2, tree.id]), "data-tree-id": tree.id, "data-session-id": id2 }, /* @__PURE__ */ import_react4.default.createElement("summary", null, tree.title), linked.has(tree.id) && /* @__PURE__ */ import_react4.default.createElement("p", null, label2("Linked card", "关联卡片"), " · ", linked.get(tree.id)), tree.description && /* @__PURE__ */ import_react4.default.createElement("p", null, tree.description), /* @__PURE__ */ import_react4.default.createElement(Steps, { tasks: tree.tasks, label: label2 }))), view.reports.filter((report) => report.source !== "no-activity").map((report) => /* @__PURE__ */ import_react4.default.createElement("details", { key: JSON.stringify([id2, report.id]) }, /* @__PURE__ */ import_react4.default.createElement("summary", null, label2("Report", "报告"), " · ", new Date(report.end).toLocaleString()), ["progress", "uncertainties", "userActions"].map((field, i) => report.summary?.[field]?.length > 0 && /* @__PURE__ */ import_react4.default.createElement("section", { key: field }, /* @__PURE__ */ import_react4.default.createElement("strong", null, [label2("Progress", "进展"), label2("Uncertainties", "待核实"), label2("User actions", "需要处理")][i]), /* @__PURE__ */ import_react4.default.createElement("ul", null, report.summary[field].map((line, n) => /* @__PURE__ */ import_react4.default.createElement("li", { key: n }, line)))))))), /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", onClick: () => void open() }, archived ? label2("Restore and open in Timeline", "恢复会话并打开官方时间线") : label2("Open in Timeline", "打开官方时间线")), error && /* @__PURE__ */ import_react4.default.createElement("p", { role: "alert" }, error));
}
function ProjectTimeline({ ctx, projectId, sessionId, sessionIds = [], cards = [], label: label2, onNavigate }) {
  const [expanded, setExpanded] = (0, import_react4.useState)(null);
  if (!ctx.sidebarRightTabs.get("timeline") || !sessionIds.length) return null;
  const open = expanded === projectId;
  return /* @__PURE__ */ import_react4.default.createElement("section", { className: "mek-board-history-section" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "aria-expanded": open, onClick: () => setExpanded(open ? null : projectId) }, label2("Session task trees and reports", "会话任务树与报告")), open && /* @__PURE__ */ import_react4.default.createElement(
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
  function Panel({ sessionId, projectId, onNavigate }) {
    (0, import_react5.useSyncExternalStore)(subscribeLocale, getLocale);
    return /* @__PURE__ */ import_react5.default.createElement(
      BoardPanel,
      {
        key: sessionId ?? "",
        sessionId,
        projectId,
        getEvents,
        openSession: (target) => {
          onNavigate?.();
          openSession(target);
        },
        openBotTask: botUi?.openTasks ? (target, taskId) => {
          onNavigate?.();
          botUi.openTasks(target, taskId);
        } : void 0,
        renderTimeline: (board) => /* @__PURE__ */ import_react5.default.createElement(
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
  function Drawer({ sessionId, projectId, close }) {
    (0, import_react5.useSyncExternalStore)(subscribeLocale, getLocale);
    return /* @__PURE__ */ import_react5.default.createElement(BoardDrawer, { close }, /* @__PURE__ */ import_react5.default.createElement(Panel, { sessionId, projectId, onNavigate: close }));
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
