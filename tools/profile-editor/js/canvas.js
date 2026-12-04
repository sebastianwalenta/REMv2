'use strict';
// Device preview interaction: clicks, inline controls and drag & drop.

/* ---------- canvas events ---------- */
const device = $('#device');
device.addEventListener('click', e => {
  const addG = e.target.closest('[data-addgroup]');
  if (addG) { addGroup(addG.dataset.addgroup); return; }
  const gact = e.target.closest('[data-gact]');
  if (gact) {
    const u = gact.closest('[data-g]').dataset.g;
    ({ select: () => selectGroup(u), add: () => addBlock(groupByUid(u)), up: () => moveGroup(u, -1), down: () => moveGroup(u, 1),
       dup: () => duplicateGroup(u), del: () => deleteGroup(u) })[gact.dataset.gact]();
    return;
  }
  const box = e.target.closest('.controll-box');
  if (!box) return;
  const act = e.target.closest('[data-act]');
  if (ui.mode === 'preview') { // behave like the device, nothing is stored
    if (act && (act.dataset.act === 'on' || act.dataset.act === 'off')) {
      const g = groupByUid(box.closest('[data-g]').dataset.g);
      const on = act.dataset.act === 'on';
      box.querySelector('.status-dot').textContent = g.type === 'action' ? (on ? 'Running' : 'Stopped') : (on ? '🟢' : '🔴');
    }
    return;
  }
  const u = box.dataset.b;
  if (act && (act.dataset.act === 'on' || act.dataset.act === 'off')) {
    const { b } = locateBlock(u);
    const v = act.dataset.act === 'on';
    sel = { kind: 'block', uid: u };
    if (b.defaultState !== v) mutate(() => { b.defaultState = v; });
    else { renderCanvas(); renderProps(); }
    setTab('props');
    return;
  }
  if (act) { if (!(sel && sel.uid === u)) { sel = { kind: 'block', uid: u }; renderProps(); device.querySelectorAll('.controll-box.sel').forEach(x => x.classList.remove('sel')); box.classList.add('sel'); setTab('props'); } return; }
  selectBlock(u);
});
device.addEventListener('dblclick', e => {
  if (ui.mode !== 'edit' || !e.target.closest('.textC')) return;
  const n = $('#pName'); if (n) { n.focus(); n.select(); }
});
device.addEventListener('input', e => {
  const act = e.target.dataset.act;
  if (!act) return;
  const box = e.target.closest('.controll-box');
  const v = e.target.value;
  if (act === 'slider') box.querySelector('.status-dot').textContent = v + '%';
  if (act === 'range' || act === 'num') {
    box.querySelector('.status-dot').textContent = v;
    const other = box.querySelector(act === 'range' ? '[data-act=num]' : '[data-act=range]');
    if (other) other.value = v;
  }
});
device.addEventListener('change', e => {
  if (e.target.matches('[data-gtype]')) { setGroupType(e.target.closest('[data-g]').dataset.g, e.target.value); return; }
  const act = e.target.dataset.act;
  if (!act || ui.mode !== 'edit') return;
  const u = e.target.closest('.controll-box').dataset.b;
  const { b } = locateBlock(u);
  const v = parseInt(e.target.value, 10) || 0;
  sel = { kind: 'block', uid: u };
  mutate(() => { b.defaultValue = v; });
  setTab('props');
});

/* ---------- drag & drop ---------- */
let drag = null;
function clearDropMarks() {
  device.querySelectorAll('.drop-before,.drop-after,.drop-end,.dragging').forEach(x => x.classList.remove('drop-before', 'drop-after', 'drop-end', 'dragging'));
}
device.addEventListener('mousedown', e => {
  const box = e.target.closest('.controll-box');
  if (box) box.draggable = ui.mode === 'edit' && !e.target.closest('input,button,select');
});
device.addEventListener('dragstart', e => {
  if (ui.mode !== 'edit') { e.preventDefault(); return; }
  const handle = e.target.closest && e.target.closest('.ed-handle');
  const box = e.target.closest && e.target.closest('.controll-box');
  if (handle) { drag = { kind: 'group', uid: handle.closest('[data-g]').dataset.g }; handle.closest('.ed-group').classList.add('dragging'); }
  else if (box) { drag = { kind: 'block', uid: box.dataset.b }; box.classList.add('dragging'); }
  else return;
  e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', drag.uid); } catch (_) { /* old browsers */ }
});
device.addEventListener('dragend', () => { drag = null; clearDropMarks(); });
device.addEventListener('dragover', e => {
  if (!drag) return;
  device.querySelectorAll('.drop-before,.drop-after,.drop-end').forEach(x => x.classList.remove('drop-before', 'drop-after', 'drop-end'));
  if (drag.kind === 'block') {
    const box = e.target.closest('.controll-box');
    const fb = e.target.closest('.ed-group') && e.target.closest('.ed-group').querySelector('.fake-border');
    if (box && box.dataset.b !== drag.uid) {
      const r = box.getBoundingClientRect();
      box.classList.add(e.clientX < r.left + r.width / 2 ? 'drop-before' : 'drop-after');
    } else if (fb && !box) fb.classList.add('drop-end');
    else if (!box) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  } else {
    const grp = e.target.closest('.ed-group');
    if (!grp) return;
    if (grp.dataset.g !== drag.uid) {
      const r = grp.getBoundingClientRect();
      grp.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }
});
device.addEventListener('drop', e => {
  if (!drag) return;
  e.preventDefault();
  const d = drag; drag = null;
  if (d.kind === 'block') {
    const before = device.querySelector('.controll-box.drop-before'), after = device.querySelector('.controll-box.drop-after');
    const end = device.querySelector('.fake-border.drop-end');
    clearDropMarks();
    const src = locateBlock(d.uid);
    let tg, ti;
    if (before || after) {
      const t = locateBlock((before || after).dataset.b);
      tg = t.g; ti = t.bi + (after ? 1 : 0);
    } else if (end) { tg = groupByUid(end.closest('[data-g]').dataset.g); ti = tg.blocks.length; }
    else return;
    if (tg === src.g && (ti === src.bi || ti === src.bi + 1)) return;
    const converted = tg.type !== src.g.type;
    mutate(() => {
      src.g.blocks.splice(src.bi, 1);
      if (tg === src.g && ti > src.bi) ti--;
      tg.blocks.splice(ti, 0, src.b);
    });
    sel = { kind: 'block', uid: d.uid }; renderCanvas(); renderProps();
    if (converted) toast(t('toast.converted', { name: src.b.name, cls: GROUP_TYPES[tg.type].cls }));
  } else {
    const before = device.querySelector('.ed-group.drop-before'), after = device.querySelector('.ed-group.drop-after');
    clearDropMarks();
    const target = before || after;
    if (!target) return;
    const from = state.groups.findIndex(g => g.uid === d.uid);
    let to = state.groups.findIndex(g => g.uid === target.dataset.g) + (after ? 1 : 0);
    if (to > from) to--;
    if (to === from) return;
    mutate(() => { const [g] = state.groups.splice(from, 1); state.groups.splice(to, 0, g); });
  }
});
