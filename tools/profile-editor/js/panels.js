'use strict';
// Side pane events: properties, pin sets, issues.

/* ---------- properties pane events ---------- */
const props = $('#pane-props');
props.addEventListener('input', e => {
  if (!sel || sel.kind !== 'block') return;
  const { b } = locateBlock(sel.uid);
  const id = e.target.id;
  if (id === 'pName') liveEdit(() => { b.name = e.target.value; });
  else if (id === 'pPins') {
    liveEdit(() => setBlockPins(b, parsePinsText(e.target.value)));
    const pins = effectivePins(state, b);
    props.querySelectorAll('[data-pin]').forEach(c => c.classList.toggle('sel', pins.includes(+c.dataset.pin)));
  } else if (id === 'pDefValR' || id === 'pDefVal') {
    const v = parseInt(e.target.value, 10);
    if (!Number.isFinite(v)) return;
    liveEdit(() => { b.defaultValue = v; });
    const other = $(id === 'pDefValR' ? '#pDefVal' : '#pDefValR'); if (other) other.value = v;
  } else if (id === 'pMax') {
    const v = parseInt(e.target.value, 10);
    if (!Number.isFinite(v)) return;
    liveEdit(() => { b.maxValue = v; });
    const r = $('#pDefValR'); if (r) r.max = Math.max(1, v);
  }
});
props.addEventListener('change', e => {
  endLiveEdit();
  const id = e.target.id;
  if (id === 'pGroupType') { setGroupType(sel.uid, e.target.value); return; }
  if (!sel || sel.kind !== 'block') return;
  const { b } = locateBlock(sel.uid);
  if (id === 'pDefState') mutate(() => { b.defaultState = e.target.checked; });
  else if (id === 'pAction') mutate(() => { b.action = e.target.value; });
  else if (id === 'pPinSet') {
    const name = e.target.value;
    mutate(() => {
      if (!name) { const cur = effectivePins(state, b); b.pinSet = null; b.pins = cur.slice(); }
      else b.pinSet = name;
    });
  } else if (id === 'pPins') renderProps();
});
props.addEventListener('focusout', endLiveEdit);
props.addEventListener('click', e => {
  const chip = e.target.closest('[data-pin]');
  if (chip && sel && sel.kind === 'block') {
    const { b } = locateBlock(sel.uid);
    const p = +chip.dataset.pin;
    const cur = effectivePins(state, b);
    mutate(() => setBlockPins(b, cur.includes(p) ? cur.filter(x => x !== p) : cur.concat(p)));
    return;
  }
  const a = e.target.closest('[data-pact]');
  if (!a || !sel) return;
  const k = a.dataset.pact;
  if (k === 'gadd') addBlock(groupByUid(sel.uid));
  else if (k === 'gdup') duplicateGroup(sel.uid);
  else if (k === 'gdel') deleteGroup(sel.uid);
  else if (k === 'bdup') duplicateBlock(sel.uid);
  else if (k === 'bdel') deleteBlock(sel.uid);
  else if (k === 'toset') {
    const { b } = locateBlock(sel.uid);
    let base = (b.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+(.)?/g, (x, c) => c ? c.toUpperCase() : '') || 'block');
    base = base[0].toLowerCase() + base.slice(1) + 'Pins';
    if (!IDENT.test(base)) base = 'pins' + base;
    let name = base, i = 2;
    while (findSet(state, name)) name = base + i++;
    mutate(() => { state.pinSets.push({ name, pins: b.pins.slice() }); b.pinSet = name; });
    toast(t('toast.setCreated', { name }));
  }
});

/* ---------- pins pane events ---------- */
const pinsPane = $('#pane-pins');
pinsPane.addEventListener('input', e => {
  if (e.target.dataset.setpins !== undefined) {
    const s = state.pinSets[+e.target.dataset.setpins];
    liveEdit(() => { s.pins = parsePinsText(e.target.value); });
  } else if (e.target.dataset.setname !== undefined) {
    const s = state.pinSets[+e.target.dataset.setname];
    const old = s.name, nu = e.target.value.trim();
    liveEdit(() => {
      allBlocks(state).forEach(({ b }) => { if (b.pinSet === old) b.pinSet = nu; });
      s.name = nu;
    });
  }
});
pinsPane.addEventListener('change', () => { endLiveEdit(); renderPins(); renderProps(); });
pinsPane.addEventListener('click', e => {
  if (e.target.closest('[data-setadd]')) {
    let i = 1; while (findSet(state, 'pinSet' + i)) i++;
    mutate(() => state.pinSets.push({ name: 'pinSet' + i, pins: [] }));
  } else if (e.target.closest('[data-setdel]')) {
    const i = +e.target.closest('[data-setdel]').dataset.setdel;
    const s = state.pinSets[i];
    mutate(() => {
      allBlocks(state).forEach(({ b }) => { if (b.pinSet === s.name) { b.pinSet = null; b.pins = s.pins.slice(); } });
      state.pinSets.splice(i, 1);
    });
  }
});

/* ---------- issues pane ---------- */
$('#pane-issues').addEventListener('click', e => {
  const el = e.target.closest('[data-issue]'); if (!el) return;
  const i = lastIssues[+el.dataset.issue];
  if (i.ref && i.ref.block && locateBlock(i.ref.block)) {
    selectBlock(i.ref.block);
    const box = device.querySelector(`[data-b="${i.ref.block}"]`); if (box) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else if (i.ref && i.ref.group) selectGroup(i.ref.group);
  else if (i.ref && i.ref.display) selectDisplay();
  else if (i.ref && i.ref.set) setTab('pins');
  else $('#className').focus();
});
