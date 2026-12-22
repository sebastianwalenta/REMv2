'use strict';
// Editor state, localStorage persistence, undo/redo and mutation helpers.

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORE_KEY = 'rem-profile-editor-v1';

let state;
let sel = null;            // { kind: 'block' | 'group', uid }
let activeTab = 'props';
let undoStack = [], redoStack = [];
let liveEditing = false;
let ui = { view: 'desktop', mode: 'edit' };

/* ---------- persistence ---------- */
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ state, ui })); } catch (e) { /* storage unavailable */ }
}
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.state && Array.isArray(d.state.groups)) {
        state = d.state;
        if (!state.display) state.display = defaultDisplay();
        if (d.ui) ui = Object.assign(ui, d.ui);
        reseedUids();
        return;
      }
    }
  } catch (e) { /* ignore */ }
  state = starterProfile();
}
function reseedUids() {
  let max = 0;
  allBlocks(state).forEach(({ g, b }) => [g.uid, b.uid].forEach(u => { const n = parseInt(String(u).slice(1), 10); if (n > max) max = n; }));
  uidCounter = max + 1;
}
function starterProfile() {
  const s = emptyProfile();
  const g = newGroup('controll');
  const b1 = newBlock(t('starter.front')); b1.pins = [12];
  const b2 = newBlock(t('starter.rear')); b2.pins = [14];
  g.blocks.push(b1, b2);
  s.groups.push(g);
  return s;
}

/* ---------- undo / mutations ---------- */
function pushUndo() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 200) undoStack.shift();
  redoStack = [];
}
function mutate(fn, { panel = true } = {}) {
  liveEditing = false;
  pushUndo();
  fn();
  refresh({ panel });
}
function liveEdit(fn, { canvas = true } = {}) {
  if (!liveEditing) { pushUndo(); liveEditing = true; }
  fn();
  save();
  if (canvas) renderCanvas();
  renderIssues(); renderCode(); renderTopbar();
}
function endLiveEdit() { liveEditing = false; }
function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  liveEditing = false;
  fixSelection(); refresh();
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  liveEditing = false;
  fixSelection(); refresh();
}
function fixSelection() {
  if (!sel) return;
  if (sel.kind === 'block' && !locateBlock(sel.uid)) sel = null;
  if (sel && sel.kind === 'group' && !state.groups.some(g => g.uid === sel.uid)) sel = null;
}
function refresh({ panel = true } = {}) {
  save();
  renderTopbar(); renderCanvas(); renderIssues(); renderCode();
  if (panel) { renderProps(); renderPins(); }
}

function locateBlock(u) {
  for (let gi = 0; gi < state.groups.length; gi++) {
    const g = state.groups[gi];
    const bi = g.blocks.findIndex(b => b.uid === u);
    if (bi >= 0) return { g, gi, b: g.blocks[bi], bi };
  }
  return null;
}
const groupByUid = u => state.groups.find(g => g.uid === u);

/* ---------- status text exactly like the firmware ---------- */
function statusText(type, b) {
  if (type === 'controll') return b.defaultState ? '🟢' : '🔴';
  if (type === 'action') return b.defaultState ? 'Running' : 'Stopped';
  if (type === 'slider') return clamp(b.defaultValue, 0, 100) + '%';
  return String(clamp(b.defaultValue, 0, b.maxValue));
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
