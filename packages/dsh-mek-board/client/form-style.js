export const formStyles = `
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
`
