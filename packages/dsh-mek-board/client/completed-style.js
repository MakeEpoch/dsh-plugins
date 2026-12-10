export const completedStyles = `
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
`
