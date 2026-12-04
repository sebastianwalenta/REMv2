'use strict';
// Editor actions: add / duplicate / delete / move blocks and groups, toast, tabs.

/* ---------- actions ---------- */
function selectBlock(u) { sel = { kind: 'block', uid: u }; setTab('props'); renderCanvas(); renderProps(); }
function selectGroup(u) { sel = { kind: 'group', uid: u }; setTab('props'); renderCanvas(); renderProps(); }
function addBlock(g) {
  const b = newBlock(uniqueBlockName(state, t('block.default')));
  if (g.type === 'inputSlider') b.maxValue = 180;
  mutate(() => g.blocks.push(b));
  selectBlock(b.uid);
  const n = $('#pName'); if (n) { n.focus(); n.select(); }
}
function cloneBlock(b) {
  const c = JSON.parse(JSON.stringify(b));
  c.uid = uid(); c.name = uniqueBlockName(state, b.name);
  return c;
}
function duplicateBlock(u) {
  const loc = locateBlock(u); if (!loc) return;
  const c = cloneBlock(loc.b);
  mutate(() => loc.g.blocks.splice(loc.bi + 1, 0, c));
  selectBlock(c.uid);
}
function deleteBlock(u) {
  const loc = locateBlock(u); if (!loc) return;
  mutate(() => loc.g.blocks.splice(loc.bi, 1));
  const next = loc.g.blocks[Math.min(loc.bi, loc.g.blocks.length - 1)];
  sel = next ? { kind: 'block', uid: next.uid } : { kind: 'group', uid: loc.g.uid };
  renderCanvas(); renderProps();
}
function addGroup(type) {
  const g = newGroup(type);
  mutate(() => state.groups.push(g));
  addBlock(g);
  $('#stage').scrollTop = $('#stage').scrollHeight;
}
function duplicateGroup(u) {
  const gi = state.groups.findIndex(g => g.uid === u);
  const g = state.groups[gi];
  const c = { uid: uid(), type: g.type, blocks: [] };
  mutate(() => {
    g.blocks.forEach(b => c.blocks.push(cloneBlock(b)));
    state.groups.splice(gi + 1, 0, c);
  });
  selectGroup(c.uid);
}
function deleteGroup(u) {
  const gi = state.groups.findIndex(g => g.uid === u);
  const g = state.groups[gi];
  if (g.blocks.length && !confirm(t('confirm.deleteGroup', { g: gi + 1, n: g.blocks.length }))) return;
  mutate(() => state.groups.splice(gi, 1));
  sel = null; renderCanvas(); renderProps();
}
function moveGroup(u, delta) {
  const gi = state.groups.findIndex(g => g.uid === u), ni = gi + delta;
  if (ni < 0 || ni >= state.groups.length) return;
  mutate(() => { const [g] = state.groups.splice(gi, 1); state.groups.splice(ni, 0, g); });
}
function setGroupType(u, type) {
  const g = groupByUid(u);
  if (!g || g.type === type) return;
  mutate(() => { g.type = type; });
}
function parsePinsText(text) {
  return text.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean).map(Number).filter(n => Number.isInteger(n));
}
function setBlockPins(b, pins) {
  const set = b.pinSet ? findSet(state, b.pinSet) : null;
  if (set) set.pins = pins; else b.pins = pins;
}
function toast(msg, ms = 2600) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), ms);
}
function setTab(tab) {
  activeTab = tab;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.ed-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + tab));
}
